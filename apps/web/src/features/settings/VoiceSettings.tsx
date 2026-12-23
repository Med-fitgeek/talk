import { messages } from "../../i18n/index.ts";

const t = messages.settings;

/** F-14: the opponent's voice in a joute, on by default. */
export function VoiceSettings({
  opponentVoice,
  onChange,
}: {
  opponentVoice: boolean;
  onChange: (opponentVoice: boolean) => void;
}) {
  return (
    <div className="setting">
      <label className="switch">
        <span>
          <strong>{t.voiceTitle}</strong>
          <span className="hint">{t.opponentVoice}</span>
        </span>
        <input
          type="checkbox"
          aria-label={t.opponentVoice}
          checked={opponentVoice}
          onChange={(event) => {
            onChange(event.target.checked);
          }}
        />
      </label>
    </div>
  );
}
