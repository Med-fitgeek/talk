import { z } from "zod";

// F-52. A browser PushSubscription as serialized by PushSubscription.toJSON().
export const PushSubscriptionJson = z.object({
  endpoint: z.url({ protocol: /^https$/ }).max(2048),
  expirationTime: z.number().nullable().optional(),
  keys: z.object({ p256dh: z.string().min(1).max(256), auth: z.string().min(1).max(64) }),
});
export type PushSubscriptionJson = z.infer<typeof PushSubscriptionJson>;

/** "HH:mm", Europe/Paris. */
export const ReminderTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

export const SetReminderRequest = z.object({
  subscription: PushSubscriptionJson,
  time: ReminderTime,
});
export const TestReminderRequest = z.object({ subscription: PushSubscriptionJson });
export const DeleteReminderRequest = z.object({ endpoint: z.url() });

export const ReminderScheduled = z.object({ nextAt: z.string() });
export type ReminderScheduled = z.infer<typeof ReminderScheduled>;

// Payload of the push message. The service worker turns it into French text.
export const PushPayload = z.object({ kind: z.enum(["daily", "test"]) });
export type PushPayload = z.infer<typeof PushPayload>;
