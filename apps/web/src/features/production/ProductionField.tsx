import { measureVoiceAnswer } from "@talk/engine";
import { type AnswerMode, MAX_PRODUCTION_LENGTH, type Transcript } from "@talk/shared";
import { useState } from "react";

import { type ApiClient, ApiError } from "../../api/client.ts";
import { useRecorder } from "../../audio/useRecorder.ts";
import { messages } from "../../i18n/index.ts";
import { useOnline } from "../../network/useOnline.ts";
import { Elapsed } from "../exercise/Elapsed.tsx";
import { MicButton } from "../exercise/MicButton.tsx";
import { ModeToggle } from "../exercise/ModeToggle.tsx";
import type { SpokenRecording } from "../exercise/Replay.tsx";
import { SoundWave } from "../exercise/SoundWave.tsx";
import { FieldReminder } from "../privacy/PrivacyNotice.tsx";

const t = messages.production;
/** There is no timer on the exercise; this only stops a forgotten recording. */
const MAX_DICTATION_MS = 60_000;

export interface ProductionAnswer {
  answerMode: AnswerMode;
  answerText: string;
  transcript: Transcript | null;
  wordsPerMinute: number | null;
  /** A spoken sentence, to hear it again on its feedback; never stored (ADR 0020). */
  recording?: SpokenRecording;
}

/** F-10: the sentence, spoken then corrected, or typed: voice first (ADR 0020). */
export function ProductionField({
  client,
  onSubmit,
  answerMode = "voice",
  onAnswerModeChange,
  label = t.yourSentence,
}: {
  client: Pick<ApiClient, "transcribe">;
  onSubmit: (answer: ProductionAnswer) => void;
  answerMode?: AnswerMode | undefined;
  onAnswerModeChange?: ((mode: AnswerMode) => void) | undefined;
  /** What the field asks for; a sentence by default. */
  label?: string | undefined;
}) {
  const online = useOnline();
  const [text, setText] = useState("");
  const [dictated, setDictated] = useState<Pick<
    ProductionAnswer,
    "transcript" | "wordsPerMinute" | "recording"
  > | null>(null);
  const [transcribing, setTranscribing] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const recorder = useRecorder({
    maxDurationMs: MAX_DICTATION_MS,
    onRecorded: ({ audio, speechOnsetMs, durationMs }) => {
      setTranscribing(true);
      client.transcribe(audio).then(
        (transcript) => {
          const metrics = measureVoiceAnswer({
            transcript,
            speechOnsetMs,
            situationShownAfterMs: 0,
          });
          setDictated({
            transcript,
            wordsPerMinute: metrics.wordsPerMinute,
            recording: { audio, durationMs },
          });
          setText(transcript.text.trim());
          setTranscribing(false);
        },
        (error: unknown) => {
          setFailure(
            error instanceof ApiError &&
              error.code === "daily_audio_quota_exceeded" &&
              error.resetsOn
              ? messages.micTest.audioQuota(error.resetsOn)
              : messages.flashDrill.transcriptionFailed,
          );
          setTranscribing(false);
        },
      );
    },
  });
  const recording = recorder.state.status === "recording";

  // Local so the choice shows at once; the profile is saved in the background.
  const [chosenMode, setChosenMode] = useState(answerMode);
  const voiceAvailable = online && recorder.state.status !== "unsupported";
  // A recording under way ends on its own screen, even if the network drops.
  const voice = recording || (voiceAvailable && chosenMode === "voice");
  /** The microphone alone: nothing to read back yet. */
  const speaking = voice && (recording || transcribing || (dictated === null && text === ""));

  function chooseMode(next: AnswerMode) {
    setChosenMode(next);
    onAnswerModeChange?.(next);
  }

  function record() {
    setFailure(null);
    void recorder.start();
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const answerText = text.trim();
        if (answerText === "") return;
        onSubmit(
          dictated
            ? { answerMode: "voice", answerText, ...dictated }
            : { answerMode: "text", answerText, transcript: null, wordsPerMinute: null },
        );
      }}
    >
      {!speaking && (
        <label className="field">
          <span>{label}</span>
          <textarea
            rows={3}
            maxLength={MAX_PRODUCTION_LENGTH}
            aria-describedby="production-privacy"
            value={text}
            onChange={(event) => {
              setText(event.target.value);
            }}
          />
        </label>
      )}
      <FieldReminder id="production-privacy" />
      {recorder.state.status !== "unsupported" && !online && (
        <p className="hint">{t.dictationNeedsNetwork}</p>
      )}
      {recorder.state.status === "denied" && <p role="alert">{messages.flashDrill.micDenied}</p>}
      {failure && <p role="alert">{failure}</p>}
      {(recording || transcribing) && (
        <p role="status" className={transcribing ? "status loading" : "status"}>
          {recording ? messages.flashDrill.recording : messages.flashDrill.transcribing}
        </p>
      )}
      <div className="actions foot">
        {speaking ? (
          <>
            {recording && (
              <>
                <Elapsed />
                <SoundWave subscribe={recorder.subscribeLevel} />
              </>
            )}
            {!transcribing && (
              <MicButton
                label={recording ? t.stop : t.speak}
                onClick={recording ? recorder.stop : record}
              />
            )}
          </>
        ) : (
          <>
            {voice && (
              <button type="button" className="button button-secondary" onClick={record}>
                {t.speakAgain}
              </button>
            )}
            <button type="submit" className="button" disabled={text.trim() === ""}>
              {t.submit}
            </button>
          </>
        )}
        {voiceAvailable && !recording && !transcribing && (
          <ModeToggle mode={chosenMode} voiceAvailable onChange={chooseMode} />
        )}
      </div>
    </form>
  );
}
