import type { Profile } from "@talk/shared";

import { messages } from "../../i18n/index.ts";

const t = messages.settings;

export type Theme = NonNullable<Profile["theme"]>;

/** ADR 0020: the theme of the device, or one of the two whatever the device says. */
export function ThemeSettings({
  theme,
  onChange,
}: {
  theme: Theme;
  onChange: (theme: Theme) => void;
}) {
  return (
    <div className="setting">
      <fieldset className="choice pills">
        <legend>{t.theme}</legend>
        {(["auto", "light", "dark"] as const).map((choice) => (
          <label key={choice}>
            <input
              type="radio"
              name="theme"
              checked={theme === choice}
              onChange={() => {
                onChange(choice);
              }}
            />
            {t.themes[choice]}
          </label>
        ))}
      </fieldset>
    </div>
  );
}
