import { describe, expect, test, vi } from "vitest";

import { ApiError, createApiClient } from "./client.ts";

const transcript = {
  text: "Bonjour.",
  words: [{ word: "Bonjour.", startMs: 300, endMs: 800 }],
  durationMs: 1000,
  language: "fr",
};

function client(response: Response) {
  const fetchMock = vi.fn<typeof fetch>(() => Promise.resolve(response));
  return {
    fetchMock,
    api: createApiClient({ baseUrl: "https://api.test", token: "t", fetch: fetchMock }),
  };
}

describe("transcribe", () => {
  test("sends the audio with its type and token, and parses the transcript", async () => {
    const { api, fetchMock } = client(Response.json(transcript));
    const audio = new Blob([new Uint8Array([1])], { type: "audio/mp4" });
    await expect(api.transcribe(audio)).resolves.toEqual(transcript);
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("https://api.test/transcribe?language=fr");
    expect(init?.headers).toMatchObject({ Authorization: "Bearer t", "Content-Type": "audio/mp4" });
  });

  test("throws an ApiError with the server's code", async () => {
    const { api } = client(Response.json({ error: "audio_too_large" }, { status: 413 }));
    await expect(api.transcribe(new Blob())).rejects.toEqual(new ApiError(413, "audio_too_large"));
  });

  test("keeps the reset date of a quota refusal", async () => {
    const { api } = client(
      Response.json(
        { error: "daily_audio_quota_exceeded", resetsOn: "2026-12-18" },
        { status: 429 },
      ),
    );
    await expect(api.transcribe(new Blob())).rejects.toEqual(
      new ApiError(429, "daily_audio_quota_exceeded", "2026-12-18"),
    );
  });

  test("rejects a response that does not match the schema", async () => {
    const { api } = client(Response.json({ text: 1 }));
    await expect(api.transcribe(new Blob())).rejects.toThrow();
  });
});
