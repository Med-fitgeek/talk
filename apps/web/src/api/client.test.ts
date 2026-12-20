import type { EvaluateRequest } from "@talk/shared";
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

describe("reminder", () => {
  const subscription = {
    endpoint: "https://push.example.test/abc",
    expirationTime: null,
    keys: { p256dh: "p", auth: "a" },
  };

  test("PUTs the subscription and time", async () => {
    const { api, fetchMock } = client(Response.json({ nextAt: "2026-12-18T07:30:00.000Z" }));
    await expect(api.setReminder(subscription, "08:30")).resolves.toEqual({
      nextAt: "2026-12-18T07:30:00.000Z",
    });
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("https://api.test/reminder");
    expect(init?.method).toBe("PUT");
    expect(JSON.parse(init?.body as string)).toEqual({ subscription, time: "08:30" });
  });

  test("DELETE sends only the endpoint", async () => {
    const { api, fetchMock } = client(new Response(null, { status: 204 }));
    await api.deleteReminder(subscription.endpoint);
    expect(JSON.parse(fetchMock.mock.calls[0]?.[1]?.body as string)).toEqual({
      endpoint: subscription.endpoint,
    });
  });
});

describe("evaluate", () => {
  const evaluation = {
    rubricVersion: "repartie-v1",
    criteria: {
      pertinence: { score: 2, justification: "Répond à l'enjeu." },
      ton: { score: 2, justification: "Adapté." },
      concision: { score: 3, justification: "Une phrase." },
      effet: { score: 2, justification: "Désamorce." },
    },
    detectedTechniques: ["technique.reformuler"],
    improvement: "Termine par une question.",
    modelAnswers: [
      { technique: "technique.reformuler", text: "Tu veux dire en retard sur quoi ?" },
      { technique: "technique.silence-assume", text: "…" },
    ],
    privacyFlag: false,
  };
  const done = {
    evaluation,
    promptVersion: "repartie-evaluate@2",
    rubricVersion: "repartie-v1",
    model: "claude-sonnet-5-5",
  };
  const request = {
    exerciseType: "flash-drill",
    rubricVersion: "repartie-v1",
    scenario: {
      id: "scenario.a",
      context: "Réunion.",
      theirLine: "En retard ?",
      register: "pro-assertif",
    },
    techniques: [
      {
        id: "technique.reformuler",
        name: "Reformuler",
        principle: "P",
        whenToUse: ["Q"],
        whenToAvoid: ["J"],
      },
    ],
    imposedTechniqueId: null,
    timeLimitSeconds: 20,
    answer: "Pas tout à fait.",
    metrics: { latencyMs: 1800, wordsPerMinute: null },
  } satisfies EvaluateRequest;

  /** An SSE body delivered in the given chunks, cut anywhere. */
  function sse(chunks: string[]): Response {
    const encoder = new TextEncoder();
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
        controller.close();
      },
    });
    return new Response(body, { headers: { "Content-Type": "text/event-stream" } });
  }

  function event(name: string, data: unknown): string {
    return `event: ${name}\ndata: ${JSON.stringify(data)}\n\n`;
  }

  test("streams the deltas, then resolves with the validated evaluation", async () => {
    const stream =
      event("delta", { text: '{"rubric' }) +
      event("delta", { text: 'Version"' }) +
      event("done", done);
    // Cut the stream in the middle of events.
    const { api, fetchMock } = client(
      sse([stream.slice(0, 17), stream.slice(17, 60), stream.slice(60)]),
    );
    const deltas: string[] = [];
    await expect(api.evaluate(request, { onDelta: (text) => deltas.push(text) })).resolves.toEqual(
      done,
    );
    expect(deltas).toEqual(['{"rubric', 'Version"']);
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("https://api.test/evaluate");
    expect(JSON.parse(init?.body as string)).toEqual(request);
  });

  test("reports a restart after an invalid output", async () => {
    const { api } = client(
      sse([
        event("delta", { text: "{" }),
        event("retry", { reason: "invalid_output" }),
        event("done", done),
      ]),
    );
    const onRetry = vi.fn();
    await api.evaluate(request, { onRetry });
    expect(onRetry).toHaveBeenCalledOnce();
  });

  test("an error event rejects with its code", async () => {
    const { api } = client(sse([event("error", { error: "evaluation_failed" })]));
    await expect(api.evaluate(request)).rejects.toEqual(new ApiError(200, "evaluation_failed"));
  });

  test("a stream that ends without a result rejects", async () => {
    const { api } = client(sse([event("delta", { text: "{" })]));
    await expect(api.evaluate(request)).rejects.toEqual(new ApiError(200, "evaluation_failed"));
  });

  test("a quota refusal rejects before any stream", async () => {
    const { api } = client(
      Response.json({ error: "daily_quota_exceeded", resetsOn: "2026-12-21" }, { status: 429 }),
    );
    await expect(api.evaluate(request)).rejects.toEqual(
      new ApiError(429, "daily_quota_exceeded", "2026-12-21"),
    );
  });
});
