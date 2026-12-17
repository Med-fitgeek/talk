import { useRegisterSW } from "virtual:pwa-register/react";

import { MicTest } from "./features/mic-test/MicTest.tsx";
import { ReminderSettings } from "./features/reminder/ReminderSettings.tsx";
import { messages } from "./i18n/index.ts";

export function App() {
  const {
    offlineReady: [offlineReady],
  } = useRegisterSW();

  return (
    <main className="app">
      <h1>{messages.app.name}</h1>
      <p className="tagline">{messages.app.tagline}</p>
      <p className="hint">{messages.status.install}</p>
      <p role="status" className="status">
        {offlineReady ? messages.status.offlineReady : ""}
      </p>
      <MicTest />
      <ReminderSettings />
    </main>
  );
}
