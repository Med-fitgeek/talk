// F-04: the export file. JSON has no dates, so each one is written as {"$date": "<ISO>"}: it comes
// back as a Date wherever it sits, the scheduler's card included.
import { BACKUP_FORMAT_VERSION, BackupData } from "@talk/shared";

export type BackupRefusal = "unreadable" | "version" | "invalid";

export type ParsedBackup = { ok: true; data: BackupData } | { ok: false; reason: BackupRefusal };

export function serializeBackup(data: BackupData): string {
  return JSON.stringify(
    { formatVersion: BACKUP_FORMAT_VERSION, ...data },
    // `value` has already been through toJSON: the date is read from its holder.
    function (this: Record<string, unknown>, key: string, value: unknown) {
      const raw = this[key];
      return raw instanceof Date ? { $date: raw.toISOString() } : value;
    },
  );
}

function reviveDate(_key: string, value: unknown): unknown {
  if (typeof value !== "object" || value === null || !("$date" in value)) return value;
  const { $date } = value;
  return typeof $date === "string" ? new Date($date) : value;
}

/** Checks the whole file before anything is replaced. */
export function parseBackup(text: string): ParsedBackup {
  let file: unknown;
  try {
    file = JSON.parse(text, reviveDate);
  } catch {
    return { ok: false, reason: "unreadable" };
  }
  if (typeof file !== "object" || file === null) return { ok: false, reason: "unreadable" };
  if (!("formatVersion" in file)) return { ok: false, reason: "invalid" };
  if (file.formatVersion !== BACKUP_FORMAT_VERSION) return { ok: false, reason: "version" };
  const parsed = BackupData.safeParse(file);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  const { profile, ...tables } = parsed.data;
  // A record of another profile would never be shown again.
  const own = Object.values(tables)
    .flat()
    .every((record) => record.profileId === profile.id);
  return own ? { ok: true, data: parsed.data } : { ok: false, reason: "invalid" };
}
