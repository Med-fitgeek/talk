import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { PushPermissionDenied } from "../../push/subscription.ts";
import { ReminderSettings } from "./ReminderSettings.tsx";

const subscription = {
  endpoint: "https://push.example.test/abc",
  expirationTime: null,
  keys: { p256dh: "p", auth: "a" },
};

function client() {
  return {
    setReminder: vi.fn(() => Promise.resolve({ nextAt: "2026-12-18T06:45:00.000Z" })),
    testReminder: vi.fn(() => Promise.resolve({ nextAt: "2026-12-17T10:01:00.000Z" })),
    deleteReminder: vi.fn(() => Promise.resolve()),
  };
}

const profileProps = { reminderTime: null, onReminderTimeChange: () => Promise.resolve() };

async function click(name: string) {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
    await Promise.resolve();
  });
}

test("enables the daily reminder at the chosen time", async () => {
  const api = client();
  const subscribe = vi.fn(() => Promise.resolve(subscription));
  const onReminderTimeChange = vi.fn(() => Promise.resolve());
  render(
    <ReminderSettings
      reminderTime={null}
      onReminderTimeChange={onReminderTimeChange}
      client={api}
      support="supported"
      subscribe={subscribe}
      existing={() => Promise.resolve(null)}
      vapidPublicKey="vapid"
    />,
  );
  fireEvent.change(screen.getByLabelText("Heure du rappel"), { target: { value: "07:45" } });
  await click("Activer le rappel");

  expect(subscribe).toHaveBeenCalledWith("vapid");
  expect(api.setReminder).toHaveBeenCalledWith(subscription, "07:45");
  expect(await screen.findByText("Rappel actif chaque jour à 07 h 45.")).toBeInTheDocument();
  expect(onReminderTimeChange).toHaveBeenCalledWith("07:45");
});

test("schedules a test notification", async () => {
  const api = client();
  render(
    <ReminderSettings
      {...profileProps}
      client={api}
      support="supported"
      subscribe={() => Promise.resolve(subscription)}
      existing={() => Promise.resolve(null)}
      vapidPublicKey="vapid"
    />,
  );
  await click("Tester dans 1 minute");
  expect(api.testReminder).toHaveBeenCalledWith(subscription);
  expect(await screen.findByText(/prévue dans une minute/)).toBeInTheDocument();
});

test("explains a refused permission", async () => {
  render(
    <ReminderSettings
      {...profileProps}
      client={client()}
      support="supported"
      subscribe={() => Promise.reject(new PushPermissionDenied())}
      existing={() => Promise.resolve(null)}
      vapidPublicKey="vapid"
    />,
  );
  await click("Activer le rappel");
  expect(await screen.findByRole("alert")).toHaveTextContent("Notifications refusées");
});

test("asks iPhone users to install the app first", () => {
  render(<ReminderSettings {...profileProps} client={client()} support="install-first" />);
  expect(screen.getByText(/installe d'abord l'app/)).toBeInTheDocument();
  expect(screen.queryByRole("button")).toBeNull();
});

test("starts from the profile's time and offers to disable an active reminder", async () => {
  const onReminderTimeChange = vi.fn(() => Promise.resolve());
  const api = client();
  const unsubscribe = vi.fn(() => Promise.resolve(true));
  render(
    <ReminderSettings
      reminderTime="06:15"
      onReminderTimeChange={onReminderTimeChange}
      client={api}
      support="supported"
      existing={() =>
        Promise.resolve({
          endpoint: subscription.endpoint,
          unsubscribe,
        } as unknown as PushSubscription)
      }
    />,
  );
  expect(screen.getByLabelText("Heure du rappel")).toHaveValue("06:15");
  // The button appears once the existing push subscription is found.
  await screen.findByRole("button", { name: "Désactiver le rappel" });
  await click("Désactiver le rappel");
  expect(api.deleteReminder).toHaveBeenCalledWith(subscription.endpoint);
  expect(unsubscribe).toHaveBeenCalled();
  expect(onReminderTimeChange).toHaveBeenCalledWith(null);
});

test("offline, says the reminder needs the network instead of failing (F-02)", () => {
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
  render(
    <ReminderSettings
      {...profileProps}
      client={client()}
      support="supported"
      existing={() => Promise.resolve(null)}
      vapidPublicKey="vapid"
    />,
  );
  expect(screen.getByText("Régler le rappel demande une connexion réseau.")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Activer le rappel" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Tester dans 1 minute" })).toBeDisabled();
  vi.restoreAllMocks();
});
