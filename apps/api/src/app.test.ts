import type { Transcript } from "@talk/shared";
import { MAX_AUDIO_BYTES } from "@talk/shared";
import { describe, expect, test, vi } from "vitest";

import { type Bindings, createApp } from "./app.ts";
import type { BuiltPrompt } from "@talk/prompts";

import type { LlmClient, LlmEvent } from "./llm.ts";
import type { ReminderGate } from "./push/reminder.ts";
import type { SpeechToText } from "./speech-to-text.ts";
import { type CounterStore, Ledger } from "./usage/ledger.ts";

const TOKEN = "test-token";
const ORIGIN = "https://web.example.test";
const env: Bindings = {
  AI: {} as unknown as Ai,
  USAGE: {} as unknown as DurableObjectNamespace,
  REMINDERS: {} as unknown as DurableObjectNamespace,
  APP_TOKEN: TOKEN,
  ANTHROPIC_API_KEY: "sk-test",
  ALLOWED_ORIGINS: ORIGIN,
  EVALUATE_MODEL: "claude-sonnet-5-5",
  EVALUATE_FALLBACK_MODEL: "claude-sonnet-5",
  JOUTE_MODEL: "claude-sonnet-5-5",
  JOUTE_FALLBACK_MODEL: "claude-sonnet-5",
  GENERATE_MODEL: "claude-haiku-5-5",
  VAPID_PUBLIC_KEY: "pub",
  VAPID_PRIVATE_KEY: "priv",
  VAPID_SUBJECT: "https://web.example.test",
};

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

const evaluationOutput = {
  rubricVersion: "repartie-v1",
  criteria: {
    pertinence: { score: 3, justification: "Répond à l'enjeu." },
    ton: { score: 2, justification: "Adapté." },
    concision: { score: 3, justification: "Deux phrases." },
    effet: { score: 2, justification: "Désamorce." },
  },
  detectedTechniques: ["technique.conceder-puis-contrer"],
  improvement: "Termine par une proposition.",
  modelAnswers: [
    {
      technique: "technique.conceder-puis-contrer",
      text: "C'est arrivé deux fois, et voici ma solution.",
    },
    { technique: "technique.demander-une-precision", text: "Sur quels dossiers en particulier ?" },
  ],
  privacyFlag: false,
};
const evaluationJson = JSON.stringify(evaluationOutput);

const doneEvent: LlmEvent = {
  type: "done",
  stopReason: "end_turn",
  model: "claude-sonnet-5-5",
  usage: [
    {
      model: "claude-sonnet-5-5",
      inputTokens: 300,
      outputTokens: 40,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
    },
  ],
};

function reply(text: string): LlmEvent[] {
  return [
    { type: "text", text: text.slice(0, 40) },
    { type: "text", text: text.slice(40) },
    doneEvent,
  ];
}
const llmEvents = reply(evaluationJson);

function memoryStore(): CounterStore {
  const map = new Map<string, number>();
  return {
    get: (key) => Promise.resolve(map.get(key)),
    put: (key, value) => {
      map.set(key, value);
      return Promise.resolve();
    },
  };
}

interface SetupOptions {
  stt?: SpeechToText["transcribe"];
  llm?: () => AsyncIterable<LlmEvent>;
  limits?: Partial<ConstructorParameters<typeof Ledger>[1]>;
}

function setup({ stt, llm, limits }: SetupOptions = {}) {
  const transcribe = vi.fn(stt ?? (() => Promise.resolve(transcript)));
  const stream = vi.fn((_prompt: BuiltPrompt, _options: { model: string; fallbackModel: string }) =>
    (
      llm ??
      async function* () {
        await Promise.resolve();
        yield* llmEvents;
      }
    )(),
  );
  const ledger = new Ledger(memoryStore(), {
    dailyClaudeCalls: 100,
    monthlyBudgetMicroUsd: 10_000_000,
    dailyAudioMs: 3_600_000,
    ...limits,
  });
  const reminder = {
    setDaily: vi.fn(() => Promise.resolve({ nextAt: Date.parse("2026-12-18T07:30:00Z") })),
    scheduleTest: vi.fn(() => Promise.resolve({ nextAt: Date.parse("2026-12-17T10:01:00Z") })),
    clear: vi.fn(() => Promise.resolve()),
  } satisfies ReminderGate;
  const reminders = vi.fn((_env: Bindings, _endpoint: string) => Promise.resolve(reminder));
  // The fake does not care about the output type of the prompt it receives.
  const client: LlmClient = { stream: (prompt, options) => stream(prompt as BuiltPrompt, options) };
  const app = createApp({
    speechToText: () => ({ transcribe }),
    llm: () => client,
    usage: () => ledger,
    reminders,
  });
  return { app, transcribe, stream, ledger, reminder, reminders };
}

type App = ReturnType<typeof setup>["app"];

function authed(headers: Record<string, string> = {}) {
  return { Authorization: `Bearer ${TOKEN}`, ...headers };
}

function postAudio(app: App, init: RequestInit = {}, query = "") {
  return app.request(
    `/transcribe${query}`,
    {
      method: "POST",
      body: new Uint8Array([1, 2, 3]),
      ...init,
      headers: authed({
        "Content-Type": "audio/webm",
        ...(init.headers as Record<string, string> | undefined),
      }),
    },
    env,
  );
}

function evaluate(
  app: App,
  body: unknown = validEvaluation,
  envOverride: { [K in keyof Bindings]?: Bindings[K] | undefined } = {},
) {
  return app.request(
    "/evaluate",
    {
      method: "POST",
      headers: authed({ "Content-Type": "application/json" }),
      body: JSON.stringify(body),
    },
    { ...env, ...envOverride },
  );
}

const card = (id: string, name: string) => ({
  id,
  name,
  principle: "Principe.",
  whenToUse: ["Quand c'est utile."],
  whenToAvoid: ["Quand ce ne l'est pas."],
});

const validEvaluation = {
  exerciseType: "flash-drill",
  rubricVersion: "repartie-v1",
  scenario: {
    id: "scenario.trop-lent",
    register: "pro-assertif",
    context: "Point hebdomadaire avec votre manager.",
    theirLine: "Tu mets trop de temps sur tes dossiers.",
  },
  techniques: [
    card("technique.conceder-puis-contrer", "Concéder puis contrer"),
    card("technique.demander-une-precision", "Demander une précision"),
  ],
  imposedTechniqueId: null,
  timeLimitSeconds: 20,
  answer: "C'est arrivé deux fois, et sur des dossiers qui ont changé en route.",
  metrics: { latencyMs: 1500, wordsPerMinute: 160 },
};

function sseEvents(text: string): { event: string; data: unknown }[] {
  return text
    .trim()
    .split("\n\n")
    .map((block) => {
      const lines = block.split("\n");
      const event =
        lines
          .find((l) => l.startsWith("event:"))
          ?.slice(6)
          .trim() ?? "";
      const data =
        lines
          .find((l) => l.startsWith("data:"))
          ?.slice(5)
          .trim() ?? "null";
      return { event, data: JSON.parse(data) as unknown };
    });
}

describe("auth", () => {
  test("rejects a missing or wrong token on every route but /health", async () => {
    const { app, transcribe } = setup();
    expect((await app.request("/health", {}, env)).status).toBe(200);
    expect((await postAudio(app, { headers: { Authorization: "Bearer nope" } })).status).toBe(401);
    expect((await app.request("/budget", {}, env)).status).toBe(401);
    expect(transcribe).not.toHaveBeenCalled();
  });

  test("fails closed when the token is not configured", async () => {
    const { app } = setup();
    const res = await app.request(
      "/budget",
      { headers: authed() },
      { ...env, APP_TOKEN: undefined },
    );
    expect(res.status).toBe(500);
  });
});

describe("POST /transcribe", () => {
  test("returns the transcript and counts its duration", async () => {
    const { app, transcribe, ledger } = setup();
    const res = await postAudio(app);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(transcript);
    expect(transcribe).toHaveBeenCalledWith(expect.any(ArrayBuffer), { language: "fr" });
    expect((await ledger.budget()).audioMinutes).toBeCloseTo(1600 / 60_000);
  });

  test("rejects non-audio bodies, unknown languages and empty audio", async () => {
    const { app } = setup();
    expect((await postAudio(app, { headers: { "Content-Type": "text/plain" } })).status).toBe(415);
    expect((await postAudio(app, {}, "?language=en")).status).toBe(400);
    expect((await postAudio(app, { body: new Uint8Array() })).status).toBe(400);
  });

  test("rejects audio over the size limit", async () => {
    const { app } = setup();
    expect((await postAudio(app, { body: new Uint8Array(MAX_AUDIO_BYTES + 1) })).status).toBe(413);
  });

  test("refuses once the daily audio quota is used", async () => {
    const { app, transcribe } = setup({ limits: { dailyAudioMs: 1000 } });
    expect((await postAudio(app)).status).toBe(200);
    const res = await postAudio(app);
    expect(res.status).toBe(429);
    expect(await res.json()).toMatchObject({ error: "daily_audio_quota_exceeded" });
    expect(transcribe).toHaveBeenCalledTimes(1);
  });

  test("maps provider failures to 502", async () => {
    const { app } = setup({ stt: () => Promise.reject(new Error("boom")) });
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect((await postAudio(app)).status).toBe(502);
  });
});

describe("POST /evaluate", () => {
  test("streams the feedback, sends the validated evaluation, then records the cost", async () => {
    const { app, stream, ledger } = setup();
    const res = await evaluate(app);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/event-stream");
    expect(sseEvents(await res.text())).toEqual([
      { event: "delta", data: { text: evaluationJson.slice(0, 40) } },
      { event: "delta", data: { text: evaluationJson.slice(40) } },
      {
        event: "done",
        data: {
          evaluation: evaluationOutput,
          promptVersion: "repartie-evaluate@6",
          rubricVersion: "repartie-v1",
          model: "claude-sonnet-5-5",
        },
      },
    ]);
    expect(stream).toHaveBeenCalledWith(expect.objectContaining({ id: "repartie-evaluate@6" }), {
      model: "claude-sonnet-5-5",
      fallbackModel: "claude-sonnet-5",
    });
    const budget = await ledger.budget();
    expect(budget.claudeCalls).toBe(1);
    expect(budget.spentUsd).toBeCloseTo((300 * 2 + 40 * 10) / 1e6);
  });

  // Backlog T0.5: "Un appel au-delà du quota est refusé proprement".
  test("refuses the call beyond the daily quota with 429 and a reset date", async () => {
    const { app, stream } = setup({ limits: { dailyClaudeCalls: 1 } });
    expect((await evaluate(app)).status).toBe(200);
    const res = await evaluate(app);
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({
      error: "daily_quota_exceeded",
      resetsOn: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) as unknown,
    });
    expect(stream).toHaveBeenCalledTimes(1);
  });

  test("refuses every call once the monthly cap is reached", async () => {
    const { app, stream } = setup({ limits: { monthlyBudgetMicroUsd: 1000 } });
    // The cost is recorded at the end of the stream, so read it fully first.
    await (await evaluate(app)).text(); // costs 1000 micro-dollars
    const res = await evaluate(app);
    expect(res.status).toBe(429);
    expect(await res.json()).toMatchObject({ error: "monthly_budget_exceeded" });
    expect(stream).toHaveBeenCalledTimes(1);
  });

  test("rejects an invalid body without spending quota", async () => {
    const { app, ledger } = setup();
    expect((await evaluate(app, { ...validEvaluation, answer: "" })).status).toBe(400);
    expect((await evaluate(app, { ...validEvaluation, exerciseType: "joute" })).status).toBe(400);
    expect((await ledger.budget()).claudeCalls).toBe(0);
  });

  test("fails closed without an API key or with an unpriced model", async () => {
    const { app, stream } = setup();
    expect((await evaluate(app, validEvaluation, { ANTHROPIC_API_KEY: undefined })).status).toBe(
      500,
    );
    expect((await evaluate(app, validEvaluation, { EVALUATE_MODEL: "claude-x" })).status).toBe(500);
    expect(stream).not.toHaveBeenCalled();
  });

  test("starts over once on an invalid output, then succeeds", async () => {
    const outputs = [
      reply(JSON.stringify({ ...evaluationOutput, modelAnswers: [] })),
      reply(evaluationJson),
    ];
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { app, ledger } = setup({
      llm: async function* () {
        await Promise.resolve();
        yield* outputs.shift() ?? [];
      },
    });
    const events = sseEvents(await (await evaluate(app)).text()).map((e) => e.event);
    expect(events).toEqual(["delta", "delta", "retry", "delta", "delta", "done"]);
    const budget = await ledger.budget();
    expect(budget.claudeCalls).toBe(1); // one call for the quota, two paid attempts
    expect(budget.spentUsd).toBeCloseTo((2 * (300 * 2 + 40 * 10)) / 1e6);
  });

  test("rejects model answers that use a technique outside the corpus sent", async () => {
    const invented = {
      ...evaluationOutput,
      modelAnswers: [
        ...evaluationOutput.modelAnswers,
        { technique: "technique.inventee", text: "x" },
      ],
    };
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { app } = setup({
      llm: async function* () {
        await Promise.resolve();
        yield* reply(JSON.stringify(invented));
      },
    });
    const events = sseEvents(await (await evaluate(app)).text());
    expect(events.map((e) => e.event)).toEqual([
      "delta",
      "delta",
      "retry",
      "delta",
      "delta",
      "error",
    ]);
  });

  test("rejects an imposed technique that is not among the cards", async () => {
    const { app } = setup();
    const res = await evaluate(app, {
      ...validEvaluation,
      imposedTechniqueId: "technique.recadrer",
    });
    expect(res.status).toBe(400);
  });

  test("sends an error event when the provider fails mid-stream", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { app } = setup({
      llm: async function* () {
        await Promise.resolve();
        yield { type: "text", text: "Bon" };
        throw new Error("overloaded");
      },
    });
    const events = sseEvents(await (await evaluate(app)).text());
    expect(events.at(-1)).toEqual({ event: "error", data: { error: "evaluation_failed" } });
  });
});

test("GET /budget reports usage against the limits", async () => {
  const { app } = setup();
  await evaluate(app);
  const res = await app.request("/budget", { headers: authed() }, env);
  expect(await res.json()).toMatchObject({ claudeCalls: 1, claudeCallsLimit: 100, capUsd: 10 });
});

describe("reminder (F-52)", () => {
  const subscription = {
    endpoint: "https://push.example.test/sub/abc",
    expirationTime: null,
    keys: { p256dh: "BPub", auth: "secret" },
  };

  function call(
    app: App,
    method: string,
    path: string,
    body: unknown,
    over: Partial<Bindings> = {},
  ) {
    return app.request(
      path,
      {
        method,
        headers: authed({ "Content-Type": "application/json" }),
        body: JSON.stringify(body),
      },
      { ...env, ...over },
    );
  }

  test("PUT /reminder schedules the daily reminder for this subscription", async () => {
    const { app, reminder, reminders } = setup();
    const res = await call(app, "PUT", "/reminder", { subscription, time: "08:30" });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ nextAt: "2026-12-18T07:30:00.000Z" });
    expect(reminders).toHaveBeenCalledWith(expect.anything(), subscription.endpoint);
    expect(reminder.setDaily).toHaveBeenCalledWith(subscription, "08:30");
  });

  test("POST /reminder/test schedules a test notification", async () => {
    const { app, reminder } = setup();
    const res = await call(app, "POST", "/reminder/test", { subscription });
    expect(await res.json()).toEqual({ nextAt: "2026-12-17T10:01:00.000Z" });
    expect(reminder.scheduleTest).toHaveBeenCalledWith(subscription);
  });

  test("DELETE /reminder clears it", async () => {
    const { app, reminder } = setup();
    const res = await call(app, "DELETE", "/reminder", { endpoint: subscription.endpoint });
    expect(res.status).toBe(204);
    expect(reminder.clear).toHaveBeenCalled();
  });

  test("rejects bad times and non-https endpoints", async () => {
    const { app, reminder } = setup();
    expect((await call(app, "PUT", "/reminder", { subscription, time: "8h30" })).status).toBe(400);
    const http = { ...subscription, endpoint: "http://push.example.test/x" };
    expect(
      (await call(app, "PUT", "/reminder", { subscription: http, time: "08:30" })).status,
    ).toBe(400);
    expect(reminder.setDaily).not.toHaveBeenCalled();
  });

  test("fails closed without VAPID keys", async () => {
    const { app, reminder } = setup();
    const res = await call(
      app,
      "PUT",
      "/reminder",
      { subscription, time: "08:30" },
      {
        VAPID_PRIVATE_KEY: "",
      },
    );
    expect(res.status).toBe(500);
    expect(reminder.setDaily).not.toHaveBeenCalled();
  });
});

describe("CORS", () => {
  test("allows only configured origins", async () => {
    const { app } = setup();
    const preflight = (origin: string) =>
      app.request(
        "/transcribe",
        { method: "OPTIONS", headers: { Origin: origin, "Access-Control-Request-Method": "POST" } },
        env,
      );
    expect((await preflight(ORIGIN)).headers.get("Access-Control-Allow-Origin")).toBe(ORIGIN);
    expect(
      (await preflight("https://evil.example.test")).headers.get("Access-Control-Allow-Origin"),
    ).toBeNull();
  });
});

describe("POST /evaluate for a free production (T2.4b)", () => {
  const request = {
    exerciseType: "production",
    rubricVersion: "production-v1",
    item: {
      kind: "word",
      id: "word.capital",
      form: "capital",
      partOfSpeech: "adjectif",
      definition: "Se dit de ce qui a une importance de premier ordre.",
      register: "courant",
      nuances: [],
      examples: ["Ce point est capital.", "Un détail capital."],
      commonMistakes: [],
    },
    register: "soutenu",
    answer: "Il est capital que nous obtenions leur accord.",
  };
  const output = {
    rubricVersion: "production-v1",
    criteria: {
      exactitude: { score: 2, justification: "Sens juste." },
      naturel: { score: 2, justification: "Naturel." },
      registre: { score: 3, justification: "Soutenu." },
    },
    correction: "Superflue.",
    betterExample: "Leur accord est capital.",
    privacyFlag: false,
  };

  function post(app: App, body: unknown) {
    return app.request(
      "/evaluate",
      {
        method: "POST",
        headers: authed({ "Content-Type": "application/json" }),
        body: JSON.stringify(body),
      },
      env,
    );
  }

  test("streams the validated evaluation with its prompt and rubric versions", async () => {
    const { app, stream } = setup({
      llm: async function* () {
        await Promise.resolve();
        yield* reply(JSON.stringify(output));
      },
    });
    const body = await (await post(app, request)).text();
    expect(body).toContain("event: done");
    expect(body).toContain('"promptVersion":"production-evaluate@4"');
    expect(body).toContain('"rubricVersion":"production-v1"');
    // The superfluous correction is dropped.
    expect(body.slice(body.indexOf("event: done"))).toContain('"correction":null');
    expect(stream.mock.calls[0]?.[0].id).toBe("production-evaluate@4");
  });

  test("refuses a request without an item, before any call", async () => {
    const { app, stream } = setup();
    const res = await post(app, { ...request, item: undefined });
    expect(res.status).toBe(400);
    expect(stream).not.toHaveBeenCalled();
  });
});

describe("POST /evaluate for a timed talk (T3.2b)", () => {
  const request = {
    exerciseType: "speaking",
    rubricVersion: "structuration-v1",
    framework: {
      id: "framework.prep",
      name: "PREP",
      steps: [
        { key: "point", label: "Point", guidance: "La position." },
        { key: "raison", label: "Raison", guidance: "Pourquoi." },
      ],
    },
    topic: { id: "topic.essai", question: "Faut-il essayer ?" },
    answerMode: "voice",
    answer: "Oui, parce que c'est rapide.",
    metrics: { durationMs: 40_000, targetMs: 60_000 },
  };
  const output = {
    rubricVersion: "structuration-v1",
    criteria: {
      cadre: { score: 3, justification: "Deux parties dans l'ordre." },
      clarte: { score: 2, justification: "Énoncé." },
      appuis: { score: 1, justification: "Vague." },
      enchainements: { score: 2, justification: "Correct." },
    },
    concision: { score: 3, justification: "Rien de trop." },
    breakdown: { point: "Oui", raison: "parce que c'est rapide" },
    improvement: "Donner un exemple.",
    restructured: "Oui, parce que c'est rapide.",
    privacyFlag: false,
  };

  function post(app: App, body: unknown) {
    return app.request(
      "/evaluate",
      {
        method: "POST",
        headers: authed({ "Content-Type": "application/json" }),
        body: JSON.stringify(body),
      },
      env,
    );
  }

  test("streams the validated evaluation with its breakdown and versions", async () => {
    const { app } = setup({
      llm: async function* () {
        await Promise.resolve();
        yield* reply(JSON.stringify(output));
      },
    });
    const body = await (await post(app, request)).text();
    const done = body.slice(body.indexOf("event: done"));
    expect(done).toContain('"promptVersion":"structuration-evaluate@2"');
    expect(done).toContain('"rubricVersion":"structuration-v1"');
    expect(done).toContain('"breakdown":{"point":"Oui","raison":"parce que c\'est rapide"}');
  });

  test("refuses a request without measures, before any call", async () => {
    const { app, stream } = setup();
    const res = await post(app, { ...request, metrics: undefined });
    expect(res.status).toBe(400);
    expect(stream).not.toHaveBeenCalled();
  });
});

describe("POST /joute (F-21)", () => {
  const exchange = (answer: string) => ({ line: "Et alors ?", answer });
  const request = (answers: string[]) => ({
    persona: {
      id: "persona.client-sceptique",
      name: "Le client sceptique",
      role: "Responsable achats fictif.",
      register: "pro-assertif",
      hiddenGoal: "Obtenir une remise.",
      style: "Froid.",
      aggressiveness: 3,
    },
    turns: 4,
    timeLimitSeconds: 20,
    techniques: validEvaluation.techniques,
    exchanges: answers.map(exchange),
  });

  const criterion = { score: 2, justification: "Tu réponds à l'enjeu." };
  const graded = (turn: number) => ({
    turn,
    criteria: { pertinence: criterion, ton: criterion, concision: criterion, effet: criterion },
    detectedTechniques: [],
  });
  const debrief = {
    rubricVersion: "repartie-v1",
    turns: [1, 2, 3, 4].map(graded),
    bestVersion: { turn: 2, technique: "technique.demander-une-precision", text: "Sur quoi ?" },
    tip: "Conclus par une question.",
    privacyFlag: false,
  };

  const answering = (...texts: string[]) => {
    let call = 0;
    return async function* () {
      await Promise.resolve();
      yield* reply(texts[call++] ?? "");
    };
  };

  function joute(app: App, body: unknown, override: Partial<Bindings> = {}) {
    return app.request(
      "/joute",
      {
        method: "POST",
        headers: authed({ "Content-Type": "application/json" }),
        body: JSON.stringify(body),
      },
      { ...env, ...override },
    );
  }

  test("streams the character's next line while turns remain", async () => {
    const line = "« Vous esquivez : et le prix, concrètement ? »";
    const { app, stream, ledger } = setup({ llm: answering(line) });
    const events = sseEvents(await (await joute(app, request(["Oui."]))).text());

    expect(events.at(-1)).toEqual({
      event: "done",
      data: {
        kind: "reply",
        reply: "Vous esquivez : et le prix, concrètement ?",
        promptVersion: "joute@2",
        model: "claude-sonnet-5-5",
      },
    });
    expect(stream.mock.calls[0]?.[0].outputSchema).toBeUndefined();
    expect((await ledger.budget()).claudeCalls).toBe(1);
    expect((await ledger.budget()).spentUsd).toBeGreaterThan(0);
  });

  test("debriefs after the last answer, a silent turn counting 0", async () => {
    const { app } = setup({ llm: answering(JSON.stringify(debrief)) });
    const events = sseEvents(await (await joute(app, request(["a", "", "c", "d"]))).text());

    const done = events.at(-1)?.data as { kind: string; debrief: typeof debrief };
    expect(done.kind).toBe("debrief");
    expect(done.debrief.turns.map((t) => t.criteria.effet.score)).toEqual([2, 0, 2, 2]);
  });

  test("starts over once on a debrief that misses a turn, then gives up", async () => {
    const short = JSON.stringify({ ...debrief, turns: [graded(1)] });
    const { app, stream } = setup({ llm: answering(short, short) });
    const events = sseEvents(await (await joute(app, request(["a", "b", "c", "d"]))).text());

    expect(events.map((e) => e.event)).toContain("retry");
    expect(events.at(-1)?.event).toBe("error");
    expect(stream).toHaveBeenCalledTimes(2);
  });

  test("starts over once on an empty line", async () => {
    const { app } = setup({ llm: answering("  ", "Et donc ?") });
    const events = sseEvents(await (await joute(app, request(["Oui."]))).text());
    expect(events.at(-1)).toMatchObject({ event: "done", data: { reply: "Et donc ?" } });
  });

  test("refuses a bad request, an exhausted quota and an unpriced model", async () => {
    const { app, stream } = setup({ limits: { dailyClaudeCalls: 0 } });
    expect((await joute(app, request(["a", "b", "c", "d", "e"]))).status).toBe(400);
    expect((await joute(app, request(["a"]))).status).toBe(429);
    expect((await joute(app, request(["a"]), { JOUTE_MODEL: "inconnu" })).status).toBe(500);
    expect(stream).not.toHaveBeenCalled();
  });
});

describe("notebook routes (F-23)", () => {
  const raw = {
    context: "Réunion avec Zébulon Testeur.",
    theirLine: "Tu as oublié ?",
    myLine: null,
    wishedLine: null,
  };
  const proposal = {
    context: "Réunion avec un collègue.",
    theirLine: "Tu as oublié ?",
    myLine: null,
    wishedLine: null,
    privacyFlag: false,
  };
  const variants = [1, 2, 3].map((n) => ({ context: "Scène.", theirLine: `Alors ${String(n)} ?` }));
  const answering = (text: string) =>
    async function* () {
      await Promise.resolve();
      yield* reply(text);
    };
  const post = (app: App, path: string, body: unknown) =>
    app.request(
      path,
      {
        method: "POST",
        headers: authed({ "Content-Type": "application/json" }),
        body: JSON.stringify(body),
      },
      env,
    );

  test("proposes an anonymized version, without logging the raw text", async () => {
    const logs = vi.spyOn(console, "log");
    const errors = vi.spyOn(console, "error");
    const { app, stream } = setup({ llm: answering(JSON.stringify(proposal)) });
    const events = sseEvents(await (await post(app, "/anonymize", raw)).text());

    expect(events.at(-1)).toMatchObject({
      event: "done",
      data: { anonymization: proposal, promptVersion: "anonymize@1" },
    });
    expect(stream.mock.calls[0]?.[1]).toMatchObject({ model: "claude-haiku-5-5" });
    expect(JSON.stringify([...logs.mock.calls, ...errors.mock.calls])).not.toContain("Zébulon");
    vi.restoreAllMocks();
  });

  test("generates three variants, and fails after two invalid outputs without logging", async () => {
    const request = { exerciseType: "flash-drill", register: "pro-assertif", source: raw };
    const good = setup({ llm: answering(JSON.stringify({ variants })) });
    const events = sseEvents(await (await post(good.app, "/generate", request)).text());
    expect(events.at(-1)).toMatchObject({ event: "done", data: { variants } });

    const errors = vi.spyOn(console, "error");
    const bad = setup({ llm: answering("Zébulon") });
    const failed = sseEvents(await (await post(bad.app, "/generate", request)).text());
    expect(failed.at(-1)?.event).toBe("error");
    expect(JSON.stringify(errors.mock.calls)).not.toContain("Zébulon");
    vi.restoreAllMocks();
  });

  test("refuses an empty field", async () => {
    const { app } = setup();
    expect((await post(app, "/anonymize", { ...raw, theirLine: " " })).status).toBe(400);
  });
});
