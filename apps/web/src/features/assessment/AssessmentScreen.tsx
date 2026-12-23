// T4.3b, F-54: the start test and the check-ups (ADR 0012). No feedback before the end, and nothing
// here touches the reviews, the statuses or the length of the talks.
import {
  assessmentItems,
  gradeSentence,
  type AssessmentItem,
  nextAssessmentItem,
  parisDayOf,
} from "@talk/engine";
import type {
  AnswerMode,
  Assessment,
  AssessmentAnswer,
  AssessmentKind,
  Attempt,
  CorpusEntry,
  Form,
  NewAttempt,
  Profile,
} from "@talk/shared";
import { useEffect, useRef, useState } from "react";

import { type ApiClient, api } from "../../api/client.ts";
import { messages } from "../../i18n/index.ts";
import { useOnline } from "../../network/useOnline.ts";
import type { Store } from "../../storage/index.ts";
import { newAttempt as drillAttempt } from "../feedback/Feedback.tsx";
import { FlashDrill } from "../flash-drill/FlashDrill.tsx";
import { newAttempt as talkAttempt } from "../speaking/TalkFeedback.tsx";
import { TimedTalk } from "../speaking/TimedTalk.tsx";
import { inTest, testDrill, testFramework } from "./answers.ts";
import { ExcerptQuestion, SentenceQuestion } from "./questions.tsx";
import { Results } from "./Results.tsx";

const t = messages.assessment;

export type AssessmentStore = Pick<
  Store,
  | "addAttempt"
  | "updateAttempt"
  | "listAttempts"
  | "addSession"
  | "updateSession"
  | "listSessions"
  | "addAssessment"
  | "updateAssessment"
>;

export interface AssessmentScreenProps {
  corpus: readonly CorpusEntry[];
  profile: Profile;
  store: AssessmentStore;
  /** The test to resume or read, or the one to start. */
  initial: Assessment | { kind: AssessmentKind; form: Form };
  onChange: (assessment: Assessment) => void;
  onLeave: () => void;
  client?: ApiClient;
}

export function AssessmentScreen({
  corpus,
  profile,
  store,
  initial,
  onChange,
  onLeave,
  client = api,
}: AssessmentScreenProps) {
  const [assessment, setAssessment] = useState<Assessment | null>("id" in initial ? initial : null);
  const [attempts, setAttempts] = useState<Attempt[] | null>(null);
  /** Changes to draw an exercise again after a failed transcription. */
  const [round, setRound] = useState(0);
  const [failed, setFailed] = useState(false);
  const busy = useRef(false);

  useEffect(() => {
    void store
      .listAttempts()
      .then(setAttempts)
      .catch((error: unknown) => {
        console.error("Could not read the attempts", error);
        setFailed(true);
      });
  }, [store]);

  function keep(next: Assessment) {
    setAssessment(next);
    onChange(next);
  }

  /** One write at a time: a double tap must not record an answer twice. */
  async function once(write: () => Promise<void>) {
    if (busy.current) return;
    busy.current = true;
    setFailed(false);
    try {
      await write();
    } catch (error) {
      console.error("Could not save the test", error);
      setFailed(true);
    } finally {
      busy.current = false;
    }
  }

  /** The session of the test in progress (architecture.md, "Session"). */
  async function openSession() {
    const sessions = await store.listSessions();
    return sessions.find((s) => s.kind === "assessment" && s.endedAt === null);
  }

  async function begin(answerMode: AnswerMode) {
    await once(async () => {
      const at = new Date();
      if (!(await openSession())) {
        await store.addSession({
          kind: "assessment",
          day: parisDayOf(at),
          plan: { minutes: profile.sessionMinutes, steps: [] },
          startedAt: at,
          endedAt: null,
          attemptIds: [],
        });
      }
      keep(
        await store.addAssessment({
          kind: initial.kind,
          form: initial.form,
          answerMode,
          attemptIds: [],
          answers: [],
          completedAt: null,
          scores: null,
        }),
      );
    });
  }

  /** Stores the answers so far, and ends the test with its last one. */
  async function save(
    current: Assessment,
    changes: { attemptIds?: string[]; answers?: AssessmentAnswer[] },
    stored: Attempt[],
  ) {
    const items = assessmentItems(corpus, current.form);
    const done = nextAssessmentItem(items, { ...current, ...changes }, stored) === null;
    const completedAt = done ? new Date() : null;
    keep(await store.updateAssessment(current.id, { ...changes, completedAt }));
    const session = await openSession();
    if (session) {
      await store.updateSession(session.id, {
        attemptIds: changes.attemptIds ?? current.attemptIds,
        endedAt: completedAt,
      });
    }
  }

  async function recordExercise(current: Assessment, attempt: NewAttempt) {
    await once(async () => {
      const session = await openSession();
      const saved = await store.addAttempt(inTest(attempt, session?.id ?? null));
      const stored = [...(attempts ?? []), saved];
      setAttempts(stored);
      await save(current, { attemptIds: [...current.attemptIds, saved.id] }, stored);
    });
  }

  async function recordAnswer(current: Assessment, answer: AssessmentAnswer) {
    await once(() => save(current, { answers: [...current.answers, answer] }, attempts ?? []));
  }

  const back = (
    <button type="button" className="button button-secondary back" onClick={onLeave}>
      {t.back}
    </button>
  );

  if (assessment === null) {
    return (
      <>
        <Intro kind={initial.kind} answerMode={profile.defaultAnswerMode} onBegin={begin} />
        {failed && <p role="alert">{t.saveFailed}</p>}
        {back}
      </>
    );
  }
  if (!attempts) return failed ? <p role="alert">{t.saveFailed}</p> : null;

  if (assessment.completedAt !== null) {
    return (
      <>
        <Results
          corpus={corpus}
          assessment={assessment}
          attempts={attempts}
          store={store}
          client={client}
          onAttempt={(updated) => {
            setAttempts((all) => (all ?? []).map((a) => (a.id === updated.id ? updated : a)));
          }}
          onScored={keep}
        />
        {back}
      </>
    );
  }

  const items = assessmentItems(corpus, assessment.form);
  const item = nextAssessmentItem(items, assessment, attempts);
  return (
    <>
      {item && (
        <p className="session-progress">{t.progress(items.indexOf(item) + 1, items.length)}</p>
      )}
      {item && (
        <Question
          key={`${item.id} ${String(round)}`}
          item={item}
          corpus={corpus}
          answerMode={assessment.answerMode}
          client={client}
          onExercise={(attempt) => void recordExercise(assessment, attempt)}
          onAnswer={(answer) => void recordAnswer(assessment, answer)}
          onRetry={() => {
            setRound((n) => n + 1);
          }}
        />
      )}
      {failed && (
        <>
          <p role="alert">{t.saveFailed}</p>
          <button
            type="button"
            className="button"
            onClick={() => {
              setFailed(false);
              setRound((n) => n + 1);
            }}
          >
            {t.retry}
          </button>
        </>
      )}
      {back}
    </>
  );
}

function Intro({
  kind,
  answerMode,
  onBegin,
}: {
  kind: AssessmentKind;
  answerMode: AnswerMode;
  onBegin: (mode: AnswerMode) => Promise<void>;
}) {
  const online = useOnline();
  const [chosen, setChosen] = useState(answerMode);
  const mode = online ? chosen : "text";
  return (
    <section className="card" aria-labelledby="assessment-title">
      <h2 id="assessment-title">
        {kind === "baseline" ? t.proposal.baselineTitle : t.proposal.monthlyTitle}
      </h2>
      <p>{t.intro}</p>
      <fieldset className="choice">
        <legend>{t.modeLegend}</legend>
        {(["voice", "text"] as const).map((choice) => (
          <label key={choice}>
            <input
              type="radio"
              name="assessment-mode"
              checked={mode === choice}
              disabled={choice === "voice" && !online}
              onChange={() => {
                setChosen(choice);
              }}
            />{" "}
            {choice === "voice" ? messages.flashDrill.modeVoice : messages.flashDrill.modeText}
          </label>
        ))}
      </fieldset>
      <p className="hint">{online ? t.modeHint : t.voiceNeedsNetwork}</p>
      <button type="button" className="button" onClick={() => void onBegin(mode)}>
        {t.begin}
      </button>
    </section>
  );
}

function Question({
  item,
  corpus,
  answerMode,
  client,
  onExercise,
  onAnswer,
  onRetry,
}: {
  item: AssessmentItem;
  corpus: readonly CorpusEntry[];
  answerMode: AnswerMode;
  client: ApiClient;
  onExercise: (attempt: NewAttempt) => void;
  onAnswer: (answer: AssessmentAnswer) => void;
  onRetry: () => void;
}) {
  const noop = () => undefined;
  if (item.kind === "scenario") {
    const drill = testDrill(corpus, item);
    return (
      <FlashDrill
        drill={drill}
        answerMode={answerMode}
        fixedMode={answerMode}
        onAnswerModeChange={noop}
        onAnswered={(answer) => {
          onExercise(drillAttempt(drill, answer));
        }}
        onSkip={onRetry}
        skipLabel={t.retry}
        client={client}
      />
    );
  }
  if (item.kind === "topic") {
    const framework = testFramework(corpus);
    if (!framework) return null;
    const talk = { framework, topic: item };
    return (
      <TimedTalk
        talk={talk}
        answerMode={answerMode}
        fixedMode={answerMode}
        onAnswerModeChange={noop}
        onAnswered={(answer) => {
          onExercise(talkAttempt(talk, answer));
        }}
        onAbandon={onRetry}
        client={client}
        spokenMs={60_000}
      />
    );
  }
  if (item.kind === "sentence") {
    return (
      <SentenceQuestion
        item={item}
        onSubmit={(answer) => {
          onAnswer({ itemId: item.id, answer, correct: gradeSentence(item.accepted, answer) });
        }}
      />
    );
  }
  return (
    <ExcerptQuestion
      item={item}
      corpus={corpus}
      onSubmit={(answer) => {
        onAnswer({ itemId: item.id, answer, correct: answer === item.figure });
      }}
    />
  );
}
