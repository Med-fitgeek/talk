import type { PushPayload } from "@talk/shared";

import { messages } from "../i18n/index.ts";

export interface NotificationContent {
  title: string;
  body: string;
}

/** Turns a push payload into the French notification text. Unknown payloads get the daily text. */
// Checked by hand rather than with the Zod schema, to keep Zod out of the service worker bundle.
export function notificationFor(data: unknown): NotificationContent {
  const kind: PushPayload["kind"] =
    typeof data === "object" && data !== null && "kind" in data && data.kind === "test"
      ? "test"
      : "daily";
  return messages.reminder.notification[kind];
}
