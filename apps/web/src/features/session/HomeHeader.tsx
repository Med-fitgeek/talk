// The top of "Aujourd'hui" (design.md section 5): greeting, streak and the week (F-53).
import { currentStreak, currentWeek, type WeekDay } from "@talk/engine";

import { messages } from "../../i18n/index.ts";
import { Laurel } from "../antique/Laurel.tsx";
import { CheckIcon } from "./CheckIcon.tsx";

const t = messages.home;

export function HomeHeader({
  title,
  answers,
  online,
  now,
}: {
  title: string;
  /** The times of every answer; null until read. */
  answers: readonly Date[] | null;
  online: boolean;
  now: Date;
}) {
  const week = answers && currentWeek(answers, now);
  return (
    <header>
      {!online && <p className="banner">{t.offline}</p>}
      <h1 className="page-title">{title}</h1>
      {answers && week && (
        <>
          <p className="streak">
            <Laurel />
            {t.days(
              currentStreak(answers, now),
              week.some((d) => d.today && d.counted),
            )}
          </p>
          <ol className="week" aria-label={t.week}>
            {week.map((day, i) => (
              <li key={day.day} className={dayClass(day)}>
                <span className="week-box" aria-hidden="true">
                  {day.counted && <CheckIcon />}
                </span>
                <span aria-hidden="true">{t.dayNames[i]?.charAt(0).toUpperCase()}</span>
                <span className="visually-hidden">
                  {t.day(t.dayNames[i] ?? "", dayState(day, week))}
                </span>
              </li>
            ))}
          </ol>
        </>
      )}
    </header>
  );
}

function dayClass({ counted, today }: WeekDay): string {
  if (counted) return "week-counted";
  return today ? "week-today" : "";
}

function dayState(day: WeekDay, week: readonly WeekDay[]) {
  if (day.today) return day.counted ? "today-counted" : "today";
  if (day.counted) return "counted";
  const today = week.find((d) => d.today);
  return today && day.day > today.day ? "ahead" : "missed";
}
