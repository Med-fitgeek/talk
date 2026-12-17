/// <reference lib="webworker" />
import { clientsClaim } from "workbox-core";
import {
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  precacheAndRoute,
} from "workbox-precaching";
import { NavigationRoute, registerRoute } from "workbox-routing";

import { notificationFor } from "../src/push/notification.ts";

declare const self: ServiceWorkerGlobalScope;

// App shell, cached at install so the app opens offline (F-02).
void self.skipWaiting();
clientsClaim();
precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();
registerRoute(new NavigationRoute(createHandlerBoundToURL("index.html")));

// Daily reminder (F-52). The payload only says which kind; the text comes from the app's strings.
self.addEventListener("push", (event) => {
  const { title, body } = notificationFor(readJson(event.data));
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      lang: "fr",
      icon: "/pwa-192x192.png",
      badge: "/pwa-64x64.png",
      tag: "talk-reminder",
      data: { url: "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const open = windows[0];
      if (open) await open.focus();
      else await self.clients.openWindow("/");
    })(),
  );
});

function readJson(data: PushMessageData | null): unknown {
  try {
    return data?.json();
  } catch {
    return null;
  }
}
