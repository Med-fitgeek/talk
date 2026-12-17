import { buildPushPayload, type VapidKeys } from "@block65/webcrypto-web-push";

import type { PushSender } from "./reminder.ts";

// Notifications older than this are not worth showing.
const TTL_SECONDS = 4 * 60 * 60;

export function webPushSender(vapid: VapidKeys): PushSender {
  return {
    async send(subscription, payload) {
      const request = await buildPushPayload(
        { data: JSON.stringify(payload), options: { ttl: TTL_SECONDS, urgency: "normal" } },
        { endpoint: subscription.endpoint, expirationTime: null, keys: subscription.keys },
        vapid,
      );
      const res = await fetch(subscription.endpoint, request);
      // 404 and 410: the browser unsubscribed or the subscription expired.
      if (res.status === 404 || res.status === 410) return "gone";
      return res.ok ? "sent" : "failed";
    },
  };
}
