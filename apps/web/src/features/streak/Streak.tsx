import { currentStreak } from "@talk/engine";

import { messages } from "../../i18n/index.ts";

/** F-53: the days in a row with an answer, on the home view. */
export function Streak({ answers, now = new Date() }: { answers: readonly Date[]; now?: Date }) {
  return <p className="streak">{messages.streak(currentStreak(answers, now))}</p>;
}
