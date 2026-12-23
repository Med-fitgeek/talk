import type { Profile } from "@talk/shared";

import { messages } from "../../i18n/index.ts";

const t = messages.settings;

/** F-50: the target length of the daily session. */
export function DurationSettings({
  minutes,
  onChange,
}: {
  minutes: Profile["sessionMinutes"];
  onChange: (minutes: Profile["sessionMinutes"]) => void;
}) {
  return (
    <section className="card">
      <fieldset className="choice">
        <legend>{t.duration}</legend>
        {([10, 15] as const).map((choice) => (
          <label key={choice}>
            <input
              type="radio"
              name="session-minutes"
              checked={minutes === choice}
              onChange={() => {
                onChange(choice);
              }}
            />{" "}
            {t.minutes(choice)}
          </label>
        ))}
      </fieldset>
      <p className="hint">{t.durationHint}</p>
    </section>
  );
}
