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
    <section className="card" aria-labelledby="voice-title">
      <h2 id="voice-title">{t.voiceTitle}</h2>
      <label>
        <input
          type="checkbox"
          checked={opponentVoice}
          onChange={(event) => {
            onChange(event.target.checked);
          }}
        />{" "}
        {t.opponentVoice}
      </label>
    </section>
  );
}
