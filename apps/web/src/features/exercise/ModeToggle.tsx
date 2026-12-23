import type { AnswerMode } from "@talk/shared";

import { messages } from "../../i18n/index.ts";

const t = messages.flashDrill;

/** F-10: the answer mode, changed by a discreet button under the start one. */
export function ModeToggle({
  mode,
  voiceAvailable,
  onChange,
}: {
  mode: AnswerMode;
  voiceAvailable: boolean;
  onChange: (mode: AnswerMode) => void;
}) {
  return (
    <button
      type="button"
      className="button button-ghost"
      disabled={!voiceAvailable}
      onClick={() => {
        onChange(mode === "voice" ? "text" : "voice");
      }}
    >
      {t.modeSwitch(mode === "voice" ? t.modeVoice : t.modeText)}
    </button>
  );
}
