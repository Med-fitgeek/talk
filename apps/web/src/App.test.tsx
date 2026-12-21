import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { App } from "./App.tsx";
import { DexieStore, TalkDatabase } from "./storage/dexie-store.ts";

vi.mock("virtual:pwa-register/react", () => ({
  useRegisterSW: () => ({
    needRefresh: [false, vi.fn()],
    offlineReady: [true, vi.fn()],
    updateServiceWorker: vi.fn(),
  }),
}));

test("shows the app name and the offline-ready status", () => {
  render(<App />);
  expect(screen.getByRole("heading", { level: 1, name: "Talk" })).toBeInTheDocument();
  expect(screen.getByText(/prête à fonctionner hors-ligne/)).toBeInTheDocument();
});

describe("privacy notice (F-05)", () => {
  let db: TalkDatabase;
  let counter = 0;
  beforeEach(() => {
    db = new TalkDatabase(`app-test-${String(counter++)}`);
  });
  afterEach(async () => {
    db.close();
    await db.delete();
  });

  test("on first use, only the notice shows until it is acknowledged", async () => {
    const store = new DexieStore(db);
    render(<App store={store} />);

    expect(await screen.findByRole("heading", { name: "Avant de commencer" })).toBeInTheDocument();
    expect(screen.getByText(/Cloudflare/)).toBeInTheDocument();
    expect(screen.getByText(/Anthropic/)).toBeInTheDocument();
    expect(screen.getByText(/ni le nom réel/)).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Drill éclair" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "J'ai compris" }));
    expect(await screen.findByRole("heading", { name: "Drill éclair" })).toBeInTheDocument();
    expect((await store.getProfile()).privacyAcknowledgedAt).toBeInstanceOf(Date);
  });

  test("once acknowledged, it does not come back on the next launch", async () => {
    const store = new DexieStore(db);
    await store.updateProfile({ privacyAcknowledgedAt: new Date() });
    render(<App store={store} />);

    expect(await screen.findByRole("heading", { name: "Drill éclair" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Avant de commencer" })).not.toBeInTheDocument();
  });

  test("today's reviews introduce a technique, and the review is kept on the device (T2.2)", async () => {
    const store = new DexieStore(db);
    await store.updateProfile({ privacyAcknowledgedAt: new Date() });
    render(<App store={store} />);

    expect(await screen.findByRole("heading", { name: "Révisions du jour" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Commencer" }));
    expect(screen.getByText("Nouvelle technique")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Passer à la carte" }));
    const group = screen.getByRole("group", { name: /Quelle technique/ });
    const [first] = within(group).getAllByRole("button");
    if (first) fireEvent.click(first);

    await waitFor(async () => {
      expect(await store.listReviewStates()).toHaveLength(1);
    });
  });

  test("the Techniques tab lists the corpus techniques in roadmap order (T2.2b)", async () => {
    const store = new DexieStore(db);
    await store.updateProfile({ privacyAcknowledgedAt: new Date() });
    render(<App store={store} />);

    fireEvent.click(await screen.findByRole("button", { name: "Techniques" }));
    const level1 = await screen.findByRole("region", { name: "Niveau 1" });
    const names = within(level1)
      .getAllByRole("button")
      .map((row) => row.querySelector(".technique-name")?.textContent);
    expect(names).toEqual([
      "Reformuler",
      "Demander une précision",
      "Retourner la question",
      "Concéder puis contrer",
      "Silence assumé",
    ]);
    // The drill is hidden, not gone.
    expect(screen.getByRole("heading", { name: "Drill éclair", hidden: true })).not.toBeVisible();
  });
});
