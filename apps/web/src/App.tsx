import type { Profile, ProfileSettings } from "@talk/shared";
import { useEffect, useState } from "react";
import corpus from "virtual:corpus";
import { useRegisterSW } from "virtual:pwa-register/react";

import { DrillScreen } from "./features/flash-drill/DrillScreen.tsx";
import { PrivacyNotice } from "./features/privacy/PrivacyNotice.tsx";
import { MicTest } from "./features/mic-test/MicTest.tsx";
import { ReminderSettings } from "./features/reminder/ReminderSettings.tsx";
import { messages } from "./i18n/index.ts";
import { type Store, requestPersistentStorage, store as defaultStore } from "./storage/index.ts";

export function App({ store = defaultStore }: { store?: Store }) {
  const {
    offlineReady: [offlineReady],
  } = useRegisterSW();
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    void store.getProfile().then(setProfile);
    // ADR 0002: data lives only here, so ask the browser to keep it.
    void requestPersistentStorage();
  }, [store]);

  async function updateProfile(changes: Partial<ProfileSettings>) {
    setProfile(await store.updateProfile(changes));
  }

  return (
    <main className="app">
      <h1>{messages.app.name}</h1>
      <p className="tagline">{messages.app.tagline}</p>
      <p className="hint">{messages.status.install}</p>
      <p role="status" className="status">
        {offlineReady ? messages.status.offlineReady : ""}
      </p>
      {profile &&
        (profile.privacyAcknowledgedAt === null ? (
          <PrivacyNotice
            onAcknowledge={() => void updateProfile({ privacyAcknowledgedAt: new Date() })}
          />
        ) : (
          <>
            <DrillScreen
              corpus={corpus}
              level={profile.levels.repartie}
              answerMode={profile.defaultAnswerMode}
              store={store}
              // F-10: the mode chosen for a drill becomes the profile's default.
              onAnswerModeChange={(defaultAnswerMode) => void updateProfile({ defaultAnswerMode })}
            />
            <MicTest />
            <ReminderSettings
              reminderTime={profile.reminderTime}
              onReminderTimeChange={(reminderTime) => updateProfile({ reminderTime })}
            />
          </>
        ))}
    </main>
  );
}
