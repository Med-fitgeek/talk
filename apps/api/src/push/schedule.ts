const TIME_ZONE = "Europe/Paris";

const partsFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

function zonedParts(date: Date): Record<string, number> {
  const parts: Record<string, number> = {};
  for (const part of partsFormatter.formatToParts(date)) {
    if (part.type !== "literal") parts[part.type] = Number(part.value);
  }
  return parts;
}

/** Offset of Paris time from UTC at this instant, in ms (3600000 in winter). */
function offsetMs(date: Date): number {
  const p = zonedParts(date);
  const asUtc = Date.UTC(
    p["year"] ?? 0,
    (p["month"] ?? 1) - 1,
    p["day"] ?? 1,
    p["hour"] ?? 0,
    p["minute"] ?? 0,
    p["second"] ?? 0,
  );
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/** The instant when Paris shows this date and time. A time skipped by DST moves forward an hour. */
function parisToUtc(year: number, month: number, day: number, hour: number, minute: number): Date {
  const wallAsUtc = Date.UTC(year, month - 1, day, hour, minute);
  const first = wallAsUtc - offsetMs(new Date(wallAsUtc));
  return new Date(wallAsUtc - offsetMs(new Date(first)));
}

/** Next instant strictly after `now` when Paris shows `time` ("HH:mm"). */
export function nextOccurrence(now: Date, time: string): Date {
  const [hour = 0, minute = 0] = time.split(":").map(Number);
  const today = zonedParts(now);
  for (let addDays = 0; addDays <= 2; addDays++) {
    const day = new Date(
      Date.UTC(today["year"] ?? 0, (today["month"] ?? 1) - 1, (today["day"] ?? 1) + addDays),
    );
    const candidate = parisToUtc(
      day.getUTCFullYear(),
      day.getUTCMonth() + 1,
      day.getUTCDate(),
      hour,
      minute,
    );
    if (candidate.getTime() > now.getTime()) return candidate;
  }
  throw new Error("unreachable");
}
