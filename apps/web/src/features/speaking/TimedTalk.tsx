import { measureTextAnswer, measureVoiceAnswer, speakingTime } from "@talk/engine";
import type { AnswerMode, CorpusEntry, Transcript } from "@talk/shared";
import { useEffect, useRef, useState } from "react";

import { type ApiClient, ApiError } from "../../api/client.ts";
import { useRecorder } from "../../audio/useRecorder.ts";
import { messages } from "../../i18n/index.ts";
import { useOnline } from "../../network/useOnline.ts";
import { Chrono } from "../exercise/Chrono.tsx";
import { MicButton } from "../exercise/MicButton.tsx";
import { ModeToggle } from "../exercise/ModeToggle.tsx";
import type { SpokenRecording } from "../exercise/Replay.tsx";
import { SoundWave } from "../exercise/SoundWave.tsx";
import { StateView } from "../exercise/StateView.tsx";
import { useShowAboveKeyboard } from "../exercise/useShowAboveKeyboard.ts";
import type { Framework } from "../catalogue/FrameworkSheet.tsx";
import { FieldReminder } from "../privacy/PrivacyNotice.tsx";

const t = messages.speaking;
const shared = messages.flashDrill;

export type Topic = Extract<CorpusEntry, { kind: "topic" }>;

export interface Talk {
  framework: Framework;
  topic: Topic;
}

export interface TalkAnswer {
  answerMode: AnswerMode;
  /** Typed answer or corrected transcript; empty when there was none. */
  answerText: string;
  transcript: Transcript | null;
  metrics: {
    latencyMs: number | null;
    wordsPerMinute: number | null;
    durationMs: number;
    targetMs: number;
    cutAtLimit: boolean;
  };
  /** A spoken talk, to hear it again on its feedback; never stored (ADR 0020). */
  recording?: SpokenRecording;
}

interface Recorded {
  audio: Blob;
  speechOnsetMs: number | null;
  durationMs: number;
}

type Phase =
  | { kind: "intro" }
  | { kind: "answering"; mode: AnswerMode }
  | { kind: "transcribing" }
  | {
      kind: "review";
      transcript: Transcript;
      metrics: TalkAnswer["metrics"];
      recording: SpokenRecording;
    }
  | { kind: "failed"; message: string; recorded: Recorded }
  | { kind: "done" };

export interface TimedTalkProps {
  talk: Talk;
  answerMode: AnswerMode;
  onAnswerModeChange: (mode: AnswerMode) => void;
  onAnswered: (answer: TalkAnswer) => void;
  /** Leave a talk whose transcription failed. */
  onAbandon: () => void;
  /** A test fixes the mode for all its answers (ADR 0012): no choice is offered. */
  fixedMode?: AnswerMode | undefined;
  client: Pick<ApiClient, "transcribe">;
  /** Time aimed at aloud (60 s, then 30 s). */
  spokenMs: number;
  now?: () => number;
}

/** One talk, from the objective to the answer: chrono, signal at the target, cut at the limit. */
export function TimedTalk({
  talk: { framework, topic },
  answerMode,
  onAnswerModeChange,
  onAnswered,
  onAbandon,
  fixedMode,
  client,
  spokenMs: latestSpokenMs,
  now = () => performance.now(),
}: TimedTalkProps) {
  const online = useOnline();
  // Fixed for the talk: an evaluation arriving meanwhile must not move the time aimed at.
  const [spokenMs] = useState(latestSpokenMs);
  const time = (mode: AnswerMode) => speakingTime(mode, spokenMs);
  const spokenSeconds = spokenMs / 1000;
  const [phase, setPhase] = useState<Phase>({ kind: "intro" });
  const [text, setText] = useState("");
  const [elapsedMs, setElapsedMs] = useState(0);

  const recordingStartedAt = useRef(0);
  const topicShownAt = useRef(0);
  const firstKeystrokeAt = useRef<number | null>(null);
  const textRef = useRef("");
  const ended = useRef<{ durationMs: number; cutAtLimit: boolean } | null>(null);

  // The chrono below stops the recording; the recorder's own limit is only a safety net.
  const recorder = useRecorder({
    maxDurationMs: time("voice").stopMs + 5000,
    now,
    onRecorded: (recorded) => {
      transcribe(recorded);
    },
  });

  function transcribe(recorded: Recorded) {
    setPhase({ kind: "transcribing" });
    const recording = { audio: recorded.audio, durationMs: recorded.durationMs };
    client.transcribe(recorded.audio).then(
      (transcript) => {
        const { latencyMs, wordsPerMinute } = measureVoiceAnswer({
          transcript,
          speechOnsetMs: recorded.speechOnsetMs,
          situationShownAfterMs: topicShownAt.current - recordingStartedAt.current,
        });
        const { durationMs, cutAtLimit } = ended.current ?? { durationMs: 0, cutAtLimit: false };
        const metrics = {
          latencyMs,
          wordsPerMinute,
          durationMs,
          targetMs: time("voice").targetMs,
          cutAtLimit,
        };
        if (transcript.text.trim() === "") {
          setPhase({ kind: "done" });
          onAnswered({ answerMode: "voice", answerText: "", transcript, metrics, recording });
          return;
        }
        setText(transcript.text.trim());
        setPhase({ kind: "review", transcript, metrics, recording });
      },
      (error: unknown) => {
        setPhase({ kind: "failed", message: failureMessage(error), recorded });
      },
    );
  }

  // Local so the choice shows at once; the profile is saved in the background.
  const [chosenMode, setChosenMode] = useState(answerMode);
  const voiceAvailable = online && recorder.state.status !== "unsupported";
  const mode: AnswerMode = fixedMode ?? (voiceAvailable ? chosenMode : "text");
  const blocked = fixedMode === "voice" && !voiceAvailable;

  function chooseMode(next: AnswerMode) {
    setChosenMode(next);
    onAnswerModeChange(next);
  }

  function finish(finishedMode: AnswerMode, cutAtLimit: boolean) {
    if (ended.current) return;
    const { targetMs, stopMs } = time(finishedMode);
    const durationMs = cutAtLimit ? stopMs : Math.round(now() - topicShownAt.current);
    ended.current = { durationMs, cutAtLimit };
    if (finishedMode === "voice") {
      recorder.stop();
      return;
    }
    const { latencyMs, wordsPerMinute } = measureTextAnswer({
      situationShownAt: topicShownAt.current,
      firstKeystrokeAt: firstKeystrokeAt.current,
    });
    setPhase({ kind: "done" });
    onAnswered({
      answerMode: "text",
      answerText: textRef.current.trim(),
      transcript: null,
      metrics: { latencyMs, wordsPerMinute, durationMs, targetMs, cutAtLimit },
    });
  }

  // The chrono starts once the topic is on screen.
  const answeringMode = phase.kind === "answering" ? phase.mode : null;
  const card = useRef<HTMLElement>(null);
  useShowAboveKeyboard(card, answeringMode === "text");
  useEffect(() => {
    if (answeringMode === null) return;
    topicShownAt.current = now();
    const end = setTimeout(() => {
      finish(answeringMode, true);
    }, time(answeringMode).stopMs);
    const tick = setInterval(() => {
      setElapsedMs(now() - topicShownAt.current);
    }, 200);
    return () => {
      clearTimeout(end);
      clearInterval(tick);
    };
    // `now` and `finish` are stable for one answer; restarting the chrono on their identity is wrong.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answeringMode]);

  async function start() {
    if (mode === "voice") {
      const startedAt = await recorder.start();
      if (startedAt === null) return;
      recordingStartedAt.current = startedAt;
    }
    setPhase({ kind: "answering", mode });
  }

  if (phase.kind === "done") return null;

  const imposed = <span className="tag">{t.constraintFramework(framework.name)}</span>;

  if (phase.kind === "intro") {
    return (
      <section className="card" aria-labelledby="speaking-title">
        <p className="tags">{imposed}</p>
        <h1 id="speaking-title">{t.title}</h1>
        <p>{t.objective(framework.name, mode, spokenSeconds)}</p>
        <p className="hidden-line">{t.hiddenTopic}</p>
        {recorder.state.status === "unsupported" ? (
          <p className="hint">{shared.voiceUnsupported}</p>
        ) : (
          !online && <p className="hint">{shared.voiceNeedsNetwork}</p>
        )}
        {recorder.state.status === "denied" && <p role="alert">{shared.micDenied}</p>}
        <div className="foot">
          {mode === "voice" ? (
            <MicButton label={t.start} disabled={blocked} onClick={() => void start()} />
          ) : (
            <button type="button" className="button" onClick={() => void start()}>
              {t.start}
            </button>
          )}
          {fixedMode === undefined && (
            <ModeToggle mode={mode} voiceAvailable={voiceAvailable} onChange={chooseMode} />
          )}
        </div>
      </section>
    );
  }

  const answering = phase.kind === "answering" ? phase.mode : null;
  return (
    <section ref={card} className="card card-answering" aria-labelledby="speaking-title">
      <h1 id="speaking-title" className="visually-hidden">
        {t.title}
      </h1>
      {answering && (
        <Chrono
          variant={answering === "voice" ? "ring" : "bar"}
          fraction={1 - elapsedMs / time(answering).targetMs}
          label={shared.timerLabel}
          text={timerText(answering, elapsedMs, time(answering).targetMs)}
          // Not past the target, where the talk goes on without a countdown.
          late={
            elapsedMs < time(answering).targetMs && time(answering).targetMs - elapsedMs <= 5000
          }
        />
      )}
      <p className="tags">{imposed}</p>
      <blockquote className="their-line" aria-label={t.topicLabel}>
        {topic.question}
      </blockquote>
      {/* The framework stays in sight, step by step. */}
      <ol className="frame-line">
        {framework.steps.map((step) => (
          <li key={step.key}>{step.label}</li>
        ))}
      </ol>

      {answering === "voice" && (
        <div className="foot">
          {/* Announced once, when the time aimed at is reached. */}
          <p role="status" className="status">
            {elapsedMs >= time("voice").targetMs ? t.targetReached : shared.recording}
          </p>
          <SoundWave subscribe={recorder.subscribeLevel} />
          <MicButton
            label={shared.finishVoice}
            onClick={() => {
              finish("voice", false);
            }}
          />
        </div>
      )}
      {answering === "text" && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            finish("text", false);
          }}
        >
          <label className="field">
            <span>{t.answerLabel}</span>
            <textarea
              rows={4}
              aria-describedby="talk-privacy"
              // The topic and the field arrive together; typing starts at once.
              autoFocus
              value={text}
              onChange={(event) => {
                firstKeystrokeAt.current ??= now();
                textRef.current = event.target.value;
                setText(event.target.value);
              }}
            />
          </label>
          <button type="submit" className="button">
            {t.save}
          </button>
          <FieldReminder id="talk-privacy" />
        </form>
      )}

      {phase.kind === "transcribing" && (
        <p role="status" className="status loading">
          {shared.transcribing}
        </p>
      )}

      {phase.kind === "review" && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setPhase({ kind: "done" });
            onAnswered({
              answerMode: "voice",
              answerText: text.trim(),
              transcript: phase.transcript,
              metrics: phase.metrics,
              recording: phase.recording,
            });
          }}
        >
          <label className="field">
            <span>{shared.transcriptLabel}</span>
            <textarea
              rows={8}
              aria-describedby="talk-transcript-privacy"
              value={text}
              onChange={(event) => {
                setText(event.target.value);
              }}
            />
          </label>
          <FieldReminder id="talk-transcript-privacy" />
          <button type="submit" className="button">
            {shared.confirm}
          </button>
        </form>
      )}

      {phase.kind === "failed" && (
        <StateView
          icon="alert"
          alert
          title={shared.transcriptionFailedTitle}
          message={phase.message}
        >
          <div className="actions">
            <button
              type="button"
              className="button"
              onClick={() => {
                transcribe(phase.recorded);
              }}
            >
              {t.retry}
            </button>
            <button type="button" className="button button-secondary" onClick={onAbandon}>
              {t.abandon}
            </button>
          </div>
        </StateView>
      )}
    </section>
  );
}

/** Aloud, the seconds left to the target, then those past it; in writing, the time left. */
function timerText(mode: AnswerMode, elapsedMs: number, targetMs: number): string {
  const left = Math.ceil((targetMs - elapsedMs) / 1000);
  if (mode === "text") return t.clock(Math.max(0, left));
  return left > 0 ? t.timeLeft(left) : t.overTime(Math.floor((elapsedMs - targetMs) / 1000));
}

function failureMessage(error: unknown): string {
  if (error instanceof ApiError && error.code === "daily_audio_quota_exceeded" && error.resetsOn) {
    return messages.micTest.audioQuota(error.resetsOn);
  }
  return shared.transcriptionFailed;
}
