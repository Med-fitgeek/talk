import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";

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

beforeEach(() => {
  localStorage.clear();
});

async function click(name: string) {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
    await Promise.resolve();
  });
}

test("enables the daily reminder at the chosen time", async () => {
  const api = client();
  const subscribe = vi.fn(() => Promise.resolve(subscription));
  render(
    <ReminderSettings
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
  expect(localStorage.getItem("talk.reminderTime")).toBe("07:45");
});

test("schedules a test notification", async () => {
  const api = client();
  render(
    <ReminderSettings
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
  render(<ReminderSettings client={client()} support="install-first" />);
  expect(screen.getByText(/installe d'abord l'app/)).toBeInTheDocument();
  expect(screen.queryByRole("button")).toBeNull();
});
