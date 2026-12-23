import { parseBackup, serializeBackup } from "@talk/engine";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { DexieStore, TalkDatabase } from "../../storage/dexie-store.ts";
import { DataSettings, type DataSettingsProps } from "./DataSettings.tsx";

let db: TalkDatabase;
let store: DexieStore;
beforeEach(() => {
  db = new TalkDatabase(`data-${crypto.randomUUID()}`);
  store = new DexieStore(db);
});
afterEach(async () => {
  cleanup();
  await db.delete();
});

function open(over: Partial<DataSettingsProps> = {}) {
  const props = {
    store,
    client: { deleteReminder: vi.fn(() => Promise.resolve()) },
    existing: () => Promise.resolve(null),
    reload: vi.fn(),
    download: vi.fn<(name: string, content: string) => void>(),
    ...over,
  };
  render(<DataSettings {...props} />);
  return props;
}

const press = (name: string) => {
  fireEvent.click(screen.getByRole("button", { name }));
};

function choose(content: string) {
  const file = new File([content], "talk.json", { type: "application/json" });
  fireEvent.change(screen.getByLabelText("Importer un fichier"), { target: { files: [file] } });
}

const subscription = (unsubscribe = vi.fn(() => Promise.resolve(true))) =>
  ({ endpoint: "https://push.example.test/sub", unsubscribe }) as unknown as PushSubscription;

/** A data set that is not the one on screen. */
async function otherExport() {
  const data = await store.exportData();
  return serializeBackup({
    ...data,
    profile: { ...data.profile, sessionMinutes: 15, reminderTime: "21:00" },
  });
}

describe("DataSettings (F-04)", () => {
  test("warns that the file holds the answers in clear, and downloads it", async () => {
    const { download } = open();
    expect(screen.getByText(/en clair/)).toBeTruthy();
    press("Exporter mes données");
    await waitFor(() => {
      expect(download).toHaveBeenCalledOnce();
    });
    const [name, content] = vi.mocked(download).mock.calls[0] ?? ["", ""];
    expect(name).toMatch(/^talk-export-\d{4}-\d{2}-\d{2}\.json$/);
    expect(parseBackup(content).ok).toBe(true);
  });

  test("imports after confirmation, keeping this device's reminder", async () => {
    await store.updateProfile({ reminderTime: "07:45" });
    const content = await otherExport();
    const { reload } = open();
    choose(content);
    await screen.findByRole("button", { name: "Remplacer mes données" });
    expect((await store.getProfile()).sessionMinutes).toBe(10);
    press("Remplacer mes données");
    await waitFor(() => {
      expect(reload).toHaveBeenCalledOnce();
    });
    expect(await store.getProfile()).toMatchObject({
      sessionMinutes: 15,
      reminderTime: "07:45",
    });
  });

  test.each([
    ["Bonjour", "Ce fichier n'est pas un export de Talk."],
    ['{"formatVersion":9}', "Ce fichier vient d'une version de Talk que cette app ne connaît pas."],
    ['{"formatVersion":1}', "Ce fichier est incomplet ou abîmé."],
  ])("refuses %s and changes nothing", async (content, message) => {
    await store.updateProfile({ sessionMinutes: 15 });
    open();
    choose(content);
    expect((await screen.findByRole("alert")).textContent).toContain(message);
    expect(screen.queryByRole("button", { name: "Remplacer mes données" })).toBeNull();
    expect((await store.getProfile()).sessionMinutes).toBe(15);
  });

  test("erases only after confirmation, the reminder first", async () => {
    await store.updateProfile({ sessionMinutes: 15 });
    const unsubscribe = vi.fn(() => Promise.resolve(true));
    const { client, reload } = open({
      existing: () => Promise.resolve(subscription(unsubscribe)),
    });
    press("Tout effacer");
    press("Annuler");
    press("Tout effacer");
    press("Effacer définitivement");
    await waitFor(() => {
      expect(reload).toHaveBeenCalledOnce();
    });
    expect(client.deleteReminder).toHaveBeenCalledWith("https://push.example.test/sub");
    expect(unsubscribe).toHaveBeenCalledOnce();
    expect(await db.profiles.count()).toBe(0);
  });

  test("says when the server could not be told, and erases only if asked again", async () => {
    await store.updateProfile({ sessionMinutes: 15 });
    const unsubscribe = vi.fn(() => Promise.resolve(true));
    const { reload } = open({
      client: { deleteReminder: () => Promise.reject(new TypeError("offline")) },
      existing: () => Promise.resolve(subscription(unsubscribe)),
    });
    press("Tout effacer");
    press("Effacer définitivement");
    expect((await screen.findByRole("alert")).textContent).toContain("Rien n'a été effacé");
    expect(await db.profiles.count()).toBe(1);
    expect(unsubscribe).not.toHaveBeenCalled();

    press("Effacer quand même");
    await screen.findByText(/Le serveur n'a pas été prévenu/);
    expect(unsubscribe).toHaveBeenCalledOnce();
    expect(await db.profiles.count()).toBe(0);
    press("Recharger l'app");
    expect(reload).toHaveBeenCalledOnce();
  });

  test("says when the reminder may still arrive", async () => {
    open({
      client: { deleteReminder: () => Promise.reject(new TypeError("offline")) },
      existing: () => Promise.resolve(subscription(vi.fn(() => Promise.resolve(false)))),
    });
    press("Tout effacer");
    press("Effacer définitivement");
    await screen.findByRole("alert");
    press("Effacer quand même");
    await screen.findByText(/le rappel peut encore arriver/);
  });
});
