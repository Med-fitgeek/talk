import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { ApiError } from "../../api/client.ts";
import { MicTest } from "./MicTest.tsx";

class FakeMediaRecorder extends EventTarget {
  static isTypeSupported = () => true;
  state: "inactive" | "recording" = "inactive";
  mimeType = "audio/mp4";
  start() {
    this.state = "recording";
  }
  stop() {
    this.state = "inactive";
    const data = Object.assign(new Event("dataavailable"), {
      data: new Blob([new Uint8Array([1])], { type: "audio/mp4" }),
    });
    this.dispatchEvent(data);
    this.dispatchEvent(new Event("stop"));
  }
}

beforeEach(() => {
  vi.stubGlobal("MediaRecorder", FakeMediaRecorder);
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: { getUserMedia: () => Promise.resolve({ getTracks: () => [] }) },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

test("records, transcribes and shows editable text with word times", async () => {
  const transcribe = vi.fn(() =>
    Promise.resolve({
      text: "Je ne suis pas d'accord.",
      words: [
        { word: "Je", startMs: 820, endMs: 900 },
        { word: "d'accord.", startMs: 1780, endMs: 2380 },
      ],
      durationMs: 2600,
      language: "fr",
    }),
  );
  render(<MicTest client={{ transcribe }} />);

  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Démarrer l'enregistrement" }));
    await Promise.resolve();
  });
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Arrêter" }));
    await Promise.resolve();
  });

  expect(transcribe).toHaveBeenCalledWith(expect.any(Blob));
  expect(await screen.findByRole("textbox")).toHaveValue("Je ne suis pas d'accord.");
  expect(screen.getByText("0,82 s")).toBeInTheDocument();
  expect(screen.getByText("1,78 s")).toBeInTheDocument();
});

test("explains a daily audio quota refusal", async () => {
  const transcribe = vi.fn(() =>
    Promise.reject(new ApiError(429, "daily_audio_quota_exceeded", "2026-12-18")),
  );
  render(<MicTest client={{ transcribe }} />);
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Démarrer l'enregistrement" }));
    await Promise.resolve();
  });
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Arrêter" }));
    await Promise.resolve();
  });
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Quota d'enregistrement du jour atteint. Il se renouvelle le 18 décembre.",
  );
});
