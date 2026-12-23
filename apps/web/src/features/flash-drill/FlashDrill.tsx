import {
  type AnswerMetrics,
  type FlashDrill as Drill,
  measureTextAnswer,
  measureVoiceAnswer,
} from "@talk/engine";
import type { AnswerMode, Transcript } from "@talk/shared";
import { useCallback, useEffect, useRef, useState } from "react";

import { type ApiClient, ApiError, api } from "../../api/client.ts";
import { useRecorder } from "../../audio/useRecorder.ts";
import { messages } from "../../i18n/index.ts";
import { useOnline } from "../../network/useOnline.ts";
import { FieldReminder } from "../privacy/PrivacyNotice.tsx";
import { objective } from "./objective.ts";

const t = messages.flashDrill;

/** What a finished flash drill hands over: the answer and its measures (F-10, F-13). */
export interface DrillAnswer {
  answerMode: AnswerMode;
  /** Typed answer or corrected transcript; empty when time ran out without an answer. */
  answerText: string;
  transcript: Transcript | null;
  metrics: AnswerMetrics;
}

/** What the card shows and times: a drill, or one turn of a joute. */
export type DrillCard = Omit<Drill, "scenario"> & {
  scenario: Pick<Drill["scenario"], "context" | "theirLine" | "register">;
};

type Phase =
  | { kind: "intro" }
  | { kind: "answering"; mode: AnswerMode }
  | { kind: "transcribing" }
  | { kind: "review"; transcript: Transcript; metrics: AnswerMetrics }
  | { kind: "failed"; message: string };

export interface FlashDrillProps {
  drill: DrillCard;
  answerMode: AnswerMode;
  onAnswerModeChange: (mode: AnswerMode) => void;
  onAnswered: (answer: DrillAnswer) => void;
  /** Leave a drill that cannot finish (transcription failed). */
  onSkip: () => void;
  skipLabel?: string | undefined;
  /** A test fixes the mode for all its answers (ADR 0012): no choice is offered. */
  fixedMode?: AnswerMode | undefined;
  /** Heading of the card; "Drill éclair" without it. */
  title?: string | undefined;
  /** A turn of a joute: no start button, the chrono starts by itself once not held. */
  autoStart?: boolean;
  /** The line is being read, aloud or by the learner: the chrono waits (ADR 0014). */
  held?: boolean;
  client?: Pick<ApiClient, "transcribe">;
  /** Monotonic clock in ms; injected by tests. */
  now?: () => number;
}

/** F-20: one situation, a chrono, an oral or written answer. */
export function FlashDrill({
  drill,
  answerMode,
  onAnswerModeChange,
  onAnswered,
  onSkip,
  skipLabel,
  fixedMode,
  title = t.title,
  autoStart = false,
  held = false,
  client = api,
  now = () => performance.now(),
}: FlashDrillProps) {
  const { scenario, timeLimitSeconds } = drill;
  const imposedName = drill.techniques.find((x) => x.id === drill.imposedTechniqueId)?.name;
  const limitMs = timeLimitSeconds * 1000;
  const online = useOnline();
  const [phase, setPhase] = useState<Phase>({ kind: "intro" });
  const [text, setText] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(timeLimitSeconds);

  const recordingStartedAt = useRef(0);
  const situationShownAt = useRef(0);
  const firstKeystrokeAt = useRef<number | null>(null);
  const finished = useRef(false);
  const textRef = useRef("");

  const recorder = useRecorder({
    // The drill's own chrono stops the recording (F-11); this is only a safety net.
    maxDurationMs: limitMs + 5000,
    now,
    onRecorded: ({ audio, speechOnsetMs }) => {
      const situationShownAfterMs = situationShownAt.current - recordingStartedAt.current;
      setPhase({ kind: "transcribing" });
      client.transcribe(audio).then(
        (transcript) => {
          const metrics = measureVoiceAnswer({ transcript, speechOnsetMs, situationShownAfterMs });
          if (transcript.words.length === 0 && transcript.text.trim() === "") {
            onAnswered({ answerMode: "voice", answerText: "", transcript, metrics });
            return;
          }
          setText(transcript.text.trim());
          setPhase({ kind: "review", transcript, metrics });
        },
        (error: unknown) => {
          setPhase({ kind: "failed", message: failureMessage(error) });
        },
      );
    },
  });

  // Local so the choice shows at once; the profile is saved in the background.
  const [chosenMode, setChosenMode] = useState(answerMode);
  const voiceAvailable = online && recorder.state.status !== "unsupported";
  const mode: AnswerMode = fixedMode ?? (voiceAvailable ? chosenMode : "text");
  /** A fixed oral mode cannot fall back on writing. */
  const blocked = fixedMode === "voice" && !voiceAvailable;

  function chooseMode(next: AnswerMode) {
    setChosenMode(next);
    onAnswerModeChange(next);
  }

  const finish = useCallback(
    (finishedMode: AnswerMode) => {
      if (finished.current) return;
      finished.current = true;
      if (finishedMode === "voice") {
        recorder.stop();
        return;
      }
      onAnswered({
        answerMode: "text",
        answerText: textRef.current.trim(),
        transcript: null,
        metrics: measureTextAnswer({
          situationShownAt: situationShownAt.current,
          firstKeystrokeAt: firstKeystrokeAt.current,
        }),
      });
    },
    [recorder, onAnswered],
  );

  // The chrono starts once the situation is on screen (F-13: latency runs from there).
  const answeringMode = phase.kind === "answering" ? phase.mode : null;
  const card = useRef<HTMLElement>(null);
  useEffect(() => {
    if (answeringMode === null) return;
    situationShownAt.current = now();
    // The header of the app would push "Valider" below a phone's screen, more so once the
    // keyboard opens. jsdom has neither scrolling nor a visual viewport.
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    const showCard = () => card.current?.scrollIntoView?.({ block: "start" });
    const viewport = window.visualViewport as VisualViewport | null | undefined;
    showCard();
    viewport?.addEventListener("resize", showCard);
    const end = setTimeout(() => {
      finish(answeringMode);
    }, limitMs);
    const tick = setInterval(() => {
      const left = limitMs - (now() - situationShownAt.current);
      setSecondsLeft(Math.max(0, Math.ceil(left / 1000)));
    }, 200);
    return () => {
      clearTimeout(end);
      clearInterval(tick);
      viewport?.removeEventListener("resize", showCard);
    };
    // `now` and `finish` are stable for one answer; restarting the chrono on their identity is wrong.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answeringMode, limitMs]);

  const started = useRef(false);
  useEffect(() => {
    if (!autoStart || held || started.current) return;
    started.current = true;
    void start();
    // Once, when the line has been read.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart, held]);

  async function start(chosen: AnswerMode = mode) {
    if (chosen === "voice") {
      const startedAt = await recorder.start();
      if (startedAt === null) return;
      recordingStartedAt.current = startedAt;
    }
    setPhase({ kind: "answering", mode: chosen });
  }

  if (phase.kind === "intro" && !autoStart) {
    return (
      <section className="card" aria-labelledby="flash-drill-title">
        <h2 id="flash-drill-title">{title}</h2>
        <p>{objective(drill)}</p>
        <p className="tag">{t.register[scenario.register]}</p>
        {/* Read before the chrono, like the objective, which names what is imposed; only the line
            waits for the start (ADR 0014). */}
        <p>
          <span className="label">{t.contextLabel} : </span>
          {scenario.context}
        </p>
        {fixedMode === undefined && (
          <fieldset className="choice">
            <legend>{t.modeLegend}</legend>
            <label>
              <input
                type="radio"
                name="answer-mode"
                checked={mode === "voice"}
                disabled={!voiceAvailable}
                onChange={() => {
                  chooseMode("voice");
                }}
              />{" "}
              {t.modeVoice}
            </label>
            <label>
              <input
                type="radio"
                name="answer-mode"
                checked={mode === "text"}
                onChange={() => {
                  chooseMode("text");
                }}
              />{" "}
              {t.modeText}
            </label>
          </fieldset>
        )}
        {recorder.state.status === "unsupported" ? (
          <p className="hint">{t.voiceUnsupported}</p>
        ) : (
          !online && <p className="hint">{t.voiceNeedsNetwork}</p>
        )}
        {recorder.state.status === "denied" && <p role="alert">{t.micDenied}</p>}
        <button type="button" className="button" disabled={blocked} onClick={() => void start()}>
          {t.start}
        </button>
      </section>
    );
  }

  return (
    <section
      ref={card}
      className={phase.kind === "answering" ? "card card-answering" : "card"}
      aria-labelledby="flash-drill-title"
    >
      <div className="drill-head">
        <h2 id="flash-drill-title">{title}</h2>
        {phase.kind === "answering" && (
          <p className="timer" role="timer" aria-label={t.timerLabel}>
            {t.secondsLeft(secondsLeft)}
          </p>
        )}
      </div>
      <p className="tag">{t.register[scenario.register]}</p>
      {imposedName && <p className="imposed">{t.imposedTechnique(imposedName)}</p>}
      <p>
        <span className="label">{t.contextLabel} : </span>
        {scenario.context}
      </p>
      <blockquote className="their-line" aria-label={t.theirLineLabel}>
        {scenario.theirLine}
      </blockquote>

      {phase.kind === "intro" && recorder.state.status === "denied" && (
        <>
          <p role="alert">{t.micDenied}</p>
          <button type="button" className="button" onClick={() => void start("text")}>
            {t.modeText}
          </button>
        </>
      )}

      {phase.kind === "answering" && (
        <>
          {phase.mode === "voice" ? (
            <>
              <p role="status" className="status">
                {t.recording}
              </p>
              <button
                type="button"
                className="button button-stop"
                onClick={() => {
                  finish("voice");
                }}
              >
                {t.finishVoice}
              </button>
            </>
          ) : (
            <>
              <label className="field">
                <span>{t.answerLabel}</span>
                <textarea
                  rows={2}
                  aria-describedby="answer-privacy"
                  // The situation and the field arrive together; typing starts at once.
                  autoFocus
                  value={text}
                  onChange={(event) => {
                    firstKeystrokeAt.current ??= now();
                    textRef.current = event.target.value;
                    setText(event.target.value);
                  }}
                />
              </label>
              <button
                type="button"
                className="button"
                onClick={() => {
                  finish("text");
                }}
              >
                {t.finishText}
              </button>
              <FieldReminder id="answer-privacy" />
            </>
          )}
        </>
      )}

      {phase.kind === "transcribing" && (
        <p role="status" className="status">
          {t.transcribing}
        </p>
      )}

      {phase.kind === "review" && (
        <>
          <label className="field">
            <span>{t.transcriptLabel}</span>
            <textarea
              rows={3}
              aria-describedby="transcript-privacy"
              value={text}
              onChange={(event) => {
                setText(event.target.value);
              }}
            />
          </label>
          <FieldReminder id="transcript-privacy" />
          <button
            type="button"
            className="button"
            onClick={() => {
              onAnswered({
                answerMode: "voice",
                answerText: text.trim(),
                transcript: phase.transcript,
                metrics: phase.metrics,
              });
            }}
          >
            {t.confirm}
          </button>
        </>
      )}

      {phase.kind === "failed" && (
        <>
          <p role="alert">{phase.message}</p>
          <button type="button" className="button" onClick={onSkip}>
            {skipLabel ?? t.next}
          </button>
        </>
      )}
    </section>
  );
}

function failureMessage(error: unknown): string {
  if (error instanceof ApiError && error.code === "daily_audio_quota_exceeded" && error.resetsOn) {
    return messages.micTest.audioQuota(error.resetsOn);
  }
  return t.transcriptionFailed;
}
