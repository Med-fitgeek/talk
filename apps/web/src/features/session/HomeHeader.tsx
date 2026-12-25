// The top of "Aujourd'hui" (design.md section 5): greeting, streak and the week (F-53).
import { currentStreak, currentWeek, type WeekDay } from "@talk/engine";

import type { CSSProperties } from "react";

import { messages } from "../../i18n/index.ts";
import { Icon } from "../exercise/Icon.tsx";
import { CheckIcon } from "./CheckIcon.tsx";

const t = messages.home;
const dateFormat = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "Europe/Paris",
});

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
  const days = answers ? currentStreak(answers, now) : 0;
  const counted = week?.some((d) => d.today && d.counted) ?? false;
  return (
    <header>
      {!online && <p className="banner">{t.offline}</p>}
      <div className="home-top">
        <p className="home-date">{dateFormat.format(now)}</p>
        {answers && (
          <p className="streak">
            <Icon name="flame" />
            <span aria-hidden="true">{t.dayChip(days)}</span>
            <span className="visually-hidden">{t.days(days, counted)}</span>
          </p>
        )}
      </div>
      <h1 className="page-title">{title}</h1>
      {week && <Week days={week} />}
    </header>
  );
}

/** The week under way, Monday to Sunday: a day counted for the streak is ticked. */
export function Week({ days }: { days: readonly WeekDay[] }) {
  return (
    <ol className="week" aria-label={t.week}>
      {days.map((day, i) => (
        <li key={day.day} className={dayClass(day)} style={{ "--day": i } as CSSProperties}>
          <span className="week-box" aria-hidden="true">
            {day.counted && <CheckIcon />}
          </span>
          <span aria-hidden="true">{t.dayNames[i]?.charAt(0).toUpperCase()}</span>
          <span className="visually-hidden">{t.day(t.dayNames[i] ?? "", dayState(day, days))}</span>
        </li>
      ))}
    </ol>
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
