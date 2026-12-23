// F-53, "Série" in specs/docs/pedagogy.md: a day in Paris counts once an exercise or a card got an
// answer. The current streak ends today, or yesterday while nothing is done yet today.
import { mondayOf } from "./progress.ts";
import { parisDayOf } from "./review.ts";

/** The day before a YYYY-MM-DD day; calendar arithmetic, so clock changes do not matter. */
function dayBefore(day: string): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

/** `answers` are the times of every answer to an exercise or a card. */
export function currentStreak(answers: readonly Date[], now: Date): number {
  const days = new Set(answers.map(parisDayOf));
  const today = parisDayOf(now);
  let day = days.has(today) ? today : dayBefore(today);
  let streak = 0;
  while (days.has(day)) {
    streak += 1;
    day = dayBefore(day);
  }
  return streak;
}

export interface WeekDay {
  /** YYYY-MM-DD, in Paris. */
  day: string;
  /** Whether the day counts for the streak. */
  counted: boolean;
  today: boolean;
}

/** The current week, Monday to Sunday, as shown on the home view (F-53). */
export function currentWeek(answers: readonly Date[], now: Date): WeekDay[] {
  const counted = new Set(answers.map(parisDayOf));
  const today = parisDayOf(now);
  const date = new Date(`${mondayOf(today)}T00:00:00Z`);
  return Array.from({ length: 7 }, () => {
    const day = date.toISOString().slice(0, 10);
    date.setUTCDate(date.getUTCDate() + 1);
    return { day, counted: counted.has(day), today: day === today };
  });
}
