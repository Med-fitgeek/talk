import type { Transcript } from "@talk/shared";
import { MAX_AUDIO_BYTES } from "@talk/shared";
import { describe, expect, test, vi } from "vitest";

import { type Bindings, createApp } from "./app.ts";
import type { SpeechToText } from "./speech-to-text.ts";

const TOKEN = "test-token";
const ORIGIN = "https://web.example.test";
const env: Bindings = { AI: {} as unknown as Ai, APP_TOKEN: TOKEN, ALLOWED_ORIGINS: ORIGIN };

const transcript: Transcript = {
  text: "Bonjour à tous.",
  words: [
    { word: "Bonjour", startMs: 420, endMs: 900 },
    { word: "à", startMs: 900, endMs: 980 },
    { word: "tous.", startMs: 980, endMs: 1400 },
  ],
  durationMs: 1600,
  language: "fr",
};

function setup(stt: SpeechToText["transcribe"] = () => Promise.resolve(transcript)) {
  const transcribe = vi.fn(stt);
  const app = createApp({ speechToText: () => ({ transcribe }) });
  return { app, transcribe };
}

function post(app: ReturnType<typeof setup>["app"], init: RequestInit = {}, query = "") {
  return app.request(
    `/transcribe${query}`,
    {
      method: "POST",
      body: new Uint8Array([1, 2, 3]),
      ...init,
      headers: {
        Authorization: `Bearer ${TOKEN}`,
        "Content-Type": "audio/webm",
        ...(init.headers as Record<string, string> | undefined),
      },
    },
    env,
  );
}

describe("POST /transcribe", () => {
  test("returns the transcript with word timestamps", async () => {
    const { app, transcribe } = setup();
    const res = await post(app);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(transcript);
    expect(transcribe).toHaveBeenCalledWith(expect.any(ArrayBuffer), { language: "fr" });
  });

  test("rejects a missing or wrong token", async () => {
    const { app, transcribe } = setup();
    expect((await post(app, { headers: { Authorization: "Bearer nope" } })).status).toBe(401);
    expect(transcribe).not.toHaveBeenCalled();
  });

  test("fails closed when the token is not configured", async () => {
    const { app } = setup();
    const res = await app.request(
      "/transcribe",
      { method: "POST", headers: { "Content-Type": "audio/webm" }, body: "x" },
      { ...env, APP_TOKEN: undefined },
    );
    expect(res.status).toBe(500);
  });

  test("rejects non-audio bodies, unknown languages and empty audio", async () => {
    const { app } = setup();
    expect((await post(app, { headers: { "Content-Type": "text/plain" } })).status).toBe(415);
    expect((await post(app, {}, "?language=en")).status).toBe(400);
    expect((await post(app, { body: new Uint8Array() })).status).toBe(400);
  });

  test("rejects audio over the size limit", async () => {
    const { app } = setup();
    const res = await post(app, { body: new Uint8Array(MAX_AUDIO_BYTES + 1) });
    expect(res.status).toBe(413);
  });

  test("maps provider failures to 502", async () => {
    const { app } = setup(() => Promise.reject(new Error("boom")));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect((await post(app)).status).toBe(502);
  });
});

describe("CORS", () => {
  test("allows only configured origins", async () => {
    const { app } = setup();
    const preflight = (origin: string) =>
      app.request(
        "/transcribe",
        {
          method: "OPTIONS",
          headers: { Origin: origin, "Access-Control-Request-Method": "POST" },
        },
        env,
      );
    expect((await preflight(ORIGIN)).headers.get("Access-Control-Allow-Origin")).toBe(ORIGIN);
    expect(
      (await preflight("https://evil.example.test")).headers.get("Access-Control-Allow-Origin"),
    ).toBeNull();
  });
});
