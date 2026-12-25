// F-21: a few timed turns against a character, then one debrief turn by turn.
import {
  type Joute,
  type PersonaEntry,
  addReply,
  answerTurn,
  isLastTurnAnswered,
  jouteTurns,
  pickPersona,
  rapiditeScore,
  readingDelayMs,
  startJoute,
} from "@talk/engine";
import type { AnswerMode, Attempt, CorpusEntry, JouteDebrief, TechniqueCard } from "@talk/shared";
import { useEffect, useRef, useState } from "react";

import { type ApiClient, api } from "../../api/client.ts";
import { speak } from "../../audio/speech.ts";
import { messages } from "../../i18n/index.ts";
import { useOnline } from "../../network/useOnline.ts";
import type { Store } from "../../storage/index.ts";
import { CriteriaList } from "../feedback/criteria.tsx";
import { evaluationFailureMessage } from "../feedback/failure.ts";
import { type DrillAnswer, type DrillCard, FlashDrill } from "../flash-drill/FlashDrill.tsx";
import { Chat } from "./Chat.tsx";
import { MicButton } from "../exercise/MicButton.tsx";
import { ModeToggle } from "../exercise/ModeToggle.tsx";
import { Replay, type SpokenRecording } from "../exercise/Replay.tsx";
import { StateView } from "../exercise/StateView.tsx";
import { debriefJoute, jouteRequest, newTurnAttempt } from "./stored-joute.ts";
import { DisputeButton } from "../feedback/DisputeButton.tsx";

const t = messages.joute;
const tf = messages.feedback;
const td = messages.flashDrill;

export interface JouteScreenProps {
  corpus: readonly CorpusEntry[];
  level: number;
  /** Those the learner knows, for the debrief. */
  techniques: readonly TechniqueCard[];
  answerMode: AnswerMode;
  onAnswerModeChange: (mode: AnswerMode) => void;
  /** F-14: the character's lines are read aloud. */
  opponentVoice: boolean;
  store: Pick<Store, "addAttempt" | "updateAttempt" | "listAttempts">;
  client?: Pick<ApiClient, "transcribe" | "joute">;
  /** Takes over after the debrief: the daily session decides what comes next. */
  onNext?: (() => void) | undefined;
  nextLabel?: string | undefined;
  random?: () => number;
  now?: () => number;
}

type Phase =
  | { kind: "intro" }
  | { kind: "turn" }
  | { kind: "replying"; preview: string; failure: string | null }
  | { kind: "debriefing"; failure: string | null }
  | { kind: "debrief"; debrief: JouteDebrief };

export function JouteScreen({
  corpus,
  level,
  techniques,
  answerMode,
  onAnswerModeChange,
  opponentVoice,
  store,
  client = api,
  onNext,
  nextLabel,
  random = Math.random,
  now,
}: JouteScreenProps) {
  const online = useOnline();
  const [recent, setRecent] = useState<string[] | null>(null);
  const [persona, setPersona] = useState<PersonaEntry | null>(null);
  const [joute, setJoute] = useState<Joute | null>(null);
  const [phase, setPhase] = useState<Phase>({ kind: "intro" });
  const [mode, setMode] = useState(answerMode);
  /** Why the chrono of the turn waits: the line is read aloud, or by the learner (ADR 0014). */
  const [hold, setHold] = useState<"voice" | "reading" | null>(null);
  /** A turn whose transcription failed starts again, in writing. */
  const [retake, setRetake] = useState(0);
  const stopReading = useRef<() => void>(() => undefined);
  /** The stored attempts of the turns, for the debrief and its Rapidité. */
  const stored = useRef<Promise<Attempt | null>[]>([]);
  const [turns, setTurns] = useState<Attempt[]>([]);
  /** The spoken turns, to hear them again on the debrief; never stored (ADR 0020). */
  const [recordings, setRecordings] = useState<ReadonlyMap<number, SpokenRecording>>(new Map());

  const pick = (recentIds: readonly string[]) =>
    pickPersona({ corpus, level, recentPersonaIds: recentIds, random });

  useEffect(() => {
    void store
      .listAttempts()
      .then((all) => all.filter((a) => a.exerciseType === "joute").flatMap((a) => a.itemIds))
      .catch(() => [])
      .then((ids) => {
        const latest = [...new Set(ids)].slice(0, 3);
        setRecent(latest);
        setPersona(pick(latest));
      });
    // Drawn once, when the screen opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** A reply may arrive after the screen is left: it must not be read then. */
  const shown = useRef(true);
  useEffect(() => {
    shown.current = true;
    return () => {
      shown.current = false;
      stopReading.current();
    };
  }, []);

  function read(line: string) {
    stopReading.current();
    if (!shown.current) return;
    if (!opponentVoice) {
      setHold("reading");
      return;
    }
    setHold("voice");
    stopReading.current = speak(line, (read) => {
      setHold(read ? null : "reading");
    });
  }

  function skipReading() {
    stopReading.current();
    setHold("reading");
  }

  const heldLine = joute?.exchanges.at(-1)?.line ?? "";
  useEffect(() => {
    if (hold !== "reading") return;
    const timer = setTimeout(() => {
      setHold(null);
    }, readingDelayMs(heldLine));
    return () => {
      clearTimeout(timer);
    };
  }, [hold, heldLine]);

  function begin() {
    if (!persona) return;
    const next = startJoute({ id: crypto.randomUUID(), persona, level, random });
    setJoute(next);
    setPhase({ kind: "turn" });
    stored.current = [];
    // Within the tap: iOS only reads aloud after a gesture.
    read(next.exchanges[0]?.line ?? "");
  }

  async function reply(current: Joute, character: PersonaEntry) {
    setPhase({ kind: "replying", preview: "", failure: null });
    let preview = "";
    try {
      const done = await client.joute(requestOf(current, character), {
        onDelta: (text) => {
          preview += text;
          setPhase({ kind: "replying", preview, failure: null });
        },
        onRetry: () => {
          preview = "";
          setPhase({ kind: "replying", preview, failure: null });
        },
      });
      if (done.kind !== "reply") throw new Error("Expected a reply");
      setJoute(addReply(current, done.reply));
      setRetake(0);
      setPhase({ kind: "turn" });
      read(done.reply);
    } catch (error: unknown) {
      setPhase({ kind: "replying", preview: "", failure: evaluationFailureMessage(error) });
    }
  }

  async function debrief(jouteId: string) {
    setPhase({ kind: "debriefing", failure: null });
    try {
      const saved = (await Promise.all(stored.current)).filter((a) => a !== null);
      setTurns(saved);
      const result = await debriefJoute(corpus, saved, jouteId, techniques, client);
      setPhase({ kind: "debrief", debrief: result.debrief });
      for (const { id, changes } of result.changes) {
        await store.updateAttempt(id, changes).catch((error: unknown) => {
          console.error("Could not update the attempt", error);
        });
      }
    } catch (error: unknown) {
      setPhase({ kind: "debriefing", failure: evaluationFailureMessage(error) });
    }
  }

  function requestOf(current: Joute, character: PersonaEntry) {
    return jouteRequest(
      character,
      current.turns === 6 ? 6 : 4,
      current.timeLimitSeconds,
      techniques,
      current.exchanges,
    );
  }

  function onAnswered(answer: DrillAnswer) {
    if (!joute || !persona) return;
    stopReading.current();
    const exchange = joute.exchanges.at(-1);
    if (!exchange) return;
    const turn = joute.exchanges.length;
    stored.current.push(
      store
        .addAttempt(
          newTurnAttempt(
            {
              persona,
              joute: { id: joute.id, turn, turns: joute.turns === 6 ? 6 : 4 },
              line: exchange.line,
              timeLimitSeconds: joute.timeLimitSeconds,
            },
            answer,
          ),
        )
        .catch((error: unknown) => {
          console.error("Could not store the attempt", error);
          return null;
        }),
    );
    const { recording } = answer;
    if (recording) setRecordings((kept) => new Map(kept).set(turn, recording));
    const answered = answerTurn(joute, answer.answerText);
    setJoute(answered);
    if (isLastTurnAnswered(answered)) void debrief(answered.id);
    else void reply(answered, persona);
  }

  function again() {
    setRecordings(new Map());
    const ids = persona ? [persona.id, ...(recent ?? [])].slice(0, 3) : [];
    setRecent(ids);
    setPersona(pick(ids));
    setJoute(null);
    setTurns([]);
    setPhase({ kind: "intro" });
  }

  if (recent === null) return null;
  if (!persona) {
    return (
      <section className="card">
        <h1>{t.title}</h1>
        <StateView icon="empty" message={t.noPersona}>
          {onNext && (
            <button type="button" className="button" onClick={onNext}>
              {nextLabel}
            </button>
          )}
        </StateView>
      </section>
    );
  }

  if (phase.kind === "intro" || !joute) {
    return (
      <section className="card" aria-labelledby="joute-title">
        <p className="tags">
          <span className="tag">{td.register[persona.register]}</span>
        </p>
        <h1 id="joute-title">{t.title}</h1>
        <p>
          <span className="label">{persona.name} : </span>
          {persona.role}
        </p>
        <p>{t.objective(jouteTurns(level))}</p>
        {!online && <p className="hint">{t.offline}</p>}
        <div className="foot">
          {mode === "voice" ? (
            <MicButton label={t.start} disabled={!online} onClick={begin} />
          ) : (
            <button type="button" className="button" disabled={!online} onClick={begin}>
              {t.start}
            </button>
          )}
          <ModeToggle
            mode={mode}
            voiceAvailable
            onChange={(value) => {
              setMode(value);
              onAnswerModeChange(value);
            }}
          />
        </div>
      </section>
    );
  }

  const exchange = joute.exchanges.at(-1);
  const number = joute.exchanges.length;

  if (phase.kind === "turn" && exchange) {
    const drill: DrillCard = {
      scenario: { register: persona.register, context: persona.role, theirLine: exchange.line },
      timeLimitSeconds: joute.timeLimitSeconds,
      techniques: [],
      imposedTechniqueId: null,
      imposedFramework: null,
    };
    return (
      <>
        {hold === "voice" && (
          <p role="status" className="status">
            {t.reading}{" "}
            <button type="button" className="button button-secondary" onClick={skipReading}>
              {t.skipReading}
            </button>
          </p>
        )}
        {hold === "reading" && (
          <p role="status" className="status">
            {t.readLine}
          </p>
        )}
        {number > 1 && <Chat name={persona.name} exchanges={joute.exchanges.slice(0, -1)} />}
        <FlashDrill
          key={`${String(number)}-${String(retake)}`}
          drill={drill}
          title={t.turn(number, joute.turns)}
          answerMode={retake > 0 ? "text" : mode}
          autoStart
          held={hold !== null}
          onAnswerModeChange={onAnswerModeChange}
          onAnswered={onAnswered}
          onSkip={() => {
            setRetake((n) => n + 1);
          }}
          skipLabel={t.writeInstead}
          client={client}
          {...(now ? { now } : {})}
        />
      </>
    );
  }

  if (phase.kind === "replying") {
    return (
      <section className="card" aria-labelledby="joute-title">
        <h1 id="joute-title">{persona.name}</h1>
        <Chat name={persona.name} exchanges={joute.exchanges} />
        {phase.failure === null ? (
          <>
            {phase.preview !== "" && (
              <blockquote className="their-line quoted">{phase.preview}</blockquote>
            )}
            <p role="status" className="status loading">
              {t.replying(persona.name)}
            </p>
          </>
        ) : (
          <StateView icon="alert" alert message={phase.failure}>
            <button type="button" className="button" onClick={() => void reply(joute, persona)}>
              {t.retry}
            </button>
          </StateView>
        )}
      </section>
    );
  }

  const finishButtons = onNext ? (
    <button type="button" className="button" onClick={onNext}>
      {nextLabel}
    </button>
  ) : (
    <button type="button" className="button" onClick={again}>
      {t.again}
    </button>
  );

  if (phase.kind === "debriefing") {
    return (
      <section className="card" aria-labelledby="joute-title">
        <h1 id="joute-title">{t.debrief}</h1>
        {phase.failure === null ? (
          <p role="status" className="status loading">
            {t.debriefing}
          </p>
        ) : (
          <>
            <p role="alert">{phase.failure}</p>
            <p className="hint">{t.debriefLater}</p>
            <button type="button" className="button" onClick={() => void debrief(joute.id)}>
              {t.askAgain}
            </button>
            {finishButtons}
          </>
        )}
      </section>
    );
  }

  if (phase.kind !== "debrief") return null;
  const { bestVersion, tip, privacyFlag } = phase.debrief;
  const techniqueName = (id: string) => techniques.find((x) => x.id === id)?.name ?? id;
  return (
    <section className="card" aria-labelledby="joute-title">
      <h1 id="joute-title">{t.debrief}</h1>
      <div className="tip">
        <h2>{t.tip}</h2>
        <p>{tip}</p>
      </div>
      {privacyFlag && <p className="notice">{tf.privacyFlag}</p>}
      {phase.debrief.turns.map((graded, index) => {
        const said = joute.exchanges[index];
        const recording = recordings.get(graded.turn);
        const attempt = turns.find((a) => a.joute?.turn === graded.turn);
        const rapidite = rapiditeScore({
          answered: said?.answer !== "",
          latencyMs: attempt?.metrics.latencyMs ?? null,
          timeLimitSeconds: joute.timeLimitSeconds,
        });
        return (
          <section key={graded.turn} aria-label={t.turn(graded.turn, joute.turns)}>
            <details>
              <summary>
                {t.turn(graded.turn, joute.turns)}
                {bestVersion.turn === graded.turn && ` · ${t.betterVersion}`}
              </summary>
              <blockquote className="their-line quoted">{said?.line}</blockquote>
              {recording && <Replay recording={recording} />}
              <p>
                <span className="label">{td.answerLabel} : </span>
                {said?.answer === "" ? messages.attempt.noAnswer : said?.answer}
              </p>
              <p>
                <span className="label">{tf.criteria.rapidite} : </span>
                {rapidite === null ? td.unmeasured : tf.score(rapidite)}
              </p>
              <CriteriaList criteria={graded.criteria} />
              {attempt && (
                <DisputeButton
                  onChange={(disputed) => {
                    void store.updateAttempt(attempt.id, { disputed }).catch((error: unknown) => {
                      console.error("Could not update the attempt", error);
                    });
                  }}
                />
              )}
              {bestVersion.turn === graded.turn && (
                <>
                  <h2>{t.betterVersion}</h2>
                  <span className="tag">{techniqueName(bestVersion.technique)}</span>
                  <p>{bestVersion.text}</p>
                </>
              )}
            </details>
          </section>
        );
      })}
      <div className="foot">{finishButtons}</div>
    </section>
  );
}
