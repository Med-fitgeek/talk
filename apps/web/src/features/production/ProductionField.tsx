import { measureVoiceAnswer } from "@talk/engine";
import { type AnswerMode, MAX_PRODUCTION_LENGTH, type Transcript } from "@talk/shared";
import { useState } from "react";

import { type ApiClient, ApiError } from "../../api/client.ts";
import { useRecorder } from "../../audio/useRecorder.ts";
import { messages } from "../../i18n/index.ts";
import { useOnline } from "../../network/useOnline.ts";
import { FieldReminder } from "../privacy/PrivacyNotice.tsx";

const t = messages.production;
/** There is no timer on the exercise; this only stops a forgotten recording. */
const MAX_DICTATION_MS = 60_000;

export interface ProductionAnswer {
  answerMode: AnswerMode;
  answerText: string;
  transcript: Transcript | null;
  wordsPerMinute: number | null;
}

/** F-10: the sentence, typed or dictated then corrected. */
export function ProductionField({
  client,
  onSubmit,
}: {
  client: Pick<ApiClient, "transcribe">;
  onSubmit: (answer: ProductionAnswer) => void;
}) {
  const online = useOnline();
  const [text, setText] = useState("");
  const [dictated, setDictated] = useState<Pick<
    ProductionAnswer,
    "transcript" | "wordsPerMinute"
  > | null>(null);
  const [transcribing, setTranscribing] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const recorder = useRecorder({
    maxDurationMs: MAX_DICTATION_MS,
    onRecorded: ({ audio, speechOnsetMs }) => {
      setTranscribing(true);
      client.transcribe(audio).then(
        (transcript) => {
          const metrics = measureVoiceAnswer({
            transcript,
            speechOnsetMs,
            situationShownAfterMs: 0,
          });
          setDictated({ transcript, wordsPerMinute: metrics.wordsPerMinute });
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
      <label className="field">
        <span>{t.yourSentence}</span>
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
      <FieldReminder id="production-privacy" />
      {recorder.state.status !== "unsupported" && !online && (
        <p className="hint">{t.dictationNeedsNetwork}</p>
      )}
      {recorder.state.status === "denied" && <p role="alert">{messages.flashDrill.micDenied}</p>}
      {failure && <p role="alert">{failure}</p>}
      {(recording || transcribing) && (
        <p role="status" className="status">
          {recording ? messages.flashDrill.recording : messages.flashDrill.transcribing}
        </p>
      )}
      <div className="actions foot">
        {recorder.state.status !== "unsupported" && (online || recording) && (
          <button
            type="button"
            className="button button-secondary"
            disabled={transcribing}
            onClick={() => {
              if (recording) {
                recorder.stop();
                return;
              }
              setFailure(null);
              void recorder.start();
            }}
          >
            {recording ? t.stop : t.dictate}
          </button>
        )}
        <button
          type="submit"
          className="button"
          disabled={recording || transcribing || text.trim() === ""}
        >
          {t.submit}
        </button>
      </div>
    </form>
  );
}
