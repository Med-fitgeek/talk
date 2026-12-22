import Anthropic from "@anthropic-ai/sdk";
import { type BuiltPrompt, buildEvaluatePrompt } from "@talk/prompts";
import {
  type ApiErrorCode,
  DeleteReminderRequest,
  type EvaluateDone,
  EvaluateRequest,
  MAX_AUDIO_BYTES,
  type QuotaRefusal,
  type ReminderScheduled,
  SetReminderRequest,
  TestReminderRequest,
  TranscribeLanguage,
} from "@talk/shared";
import { type Context, Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";
import { streamSSE } from "hono/streaming";

import type { LlmClient } from "./llm.ts";
import { costMicroUsd, isPriced } from "./pricing.ts";
import type { ReminderGate } from "./push/reminder.ts";
import type { SpeechToText } from "./speech-to-text.ts";
import type { UsageGate } from "./usage/ledger.ts";

export interface Bindings {
  AI: Ai;
  USAGE: DurableObjectNamespace;
  REMINDERS: DurableObjectNamespace;
  /** Secret shared with the web app (NF-03). */
  APP_TOKEN?: string;
  /** Secret. Never sent to the client (NF-03). */
  ANTHROPIC_API_KEY?: string;
  /** Comma-separated origins allowed by CORS. */
  ALLOWED_ORIGINS?: string;
  /** Model ids are server configuration, not code (ADR 0003). */
  EVALUATE_MODEL?: string;
  EVALUATE_FALLBACK_MODEL?: string;
  DAILY_CLAUDE_CALLS?: string;
  MONTHLY_BUDGET_USD?: string;
  DAILY_AUDIO_MINUTES?: string;
  /** Web Push (F-52). The private key is a secret; the public key is also built into the web app. */
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_KEY?: string;
  VAPID_SUBJECT?: string;
}

export interface Dependencies {
  speechToText: (env: Bindings) => SpeechToText;
  llm: (env: Bindings) => LlmClient;
  usage: (env: Bindings) => UsageGate;
  /** The reminder of one push subscription, found by its endpoint. */
  reminders: (env: Bindings, endpoint: string) => Promise<ReminderGate>;
}

type AppContext = Context<{ Bindings: Bindings }>;

export function createApp(deps: Dependencies) {
  const app = new Hono<{ Bindings: Bindings }>();

  // NF-04: log request metadata only, never bodies, transcripts or feedback.
  app.use(async (c, next) => {
    const started = Date.now();
    await next();
    console.log(
      JSON.stringify({
        method: c.req.method,
        path: c.req.path,
        status: c.res.status,
        ms: Date.now() - started,
      }),
    );
  });

  app.use(
    cors({
      origin: (origin, c) => (allowedOrigins(c.env as Bindings).includes(origin) ? origin : null),
      allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
      allowHeaders: ["Authorization", "Content-Type"],
      maxAge: 86400,
    }),
  );

  app.get("/health", (c) => c.json({ ok: true }));

  // Every other route needs the app token.
  app.use(async (c, next) => {
    const token = c.env.APP_TOKEN;
    if (!token) return fail(c, 500, "server_misconfigured");
    const header = c.req.header("Authorization") ?? "";
    const provided = header.startsWith("Bearer ") ? header.slice("Bearer ".length) : "";
    if (!(await safeEqual(provided, token))) return fail(c, 401, "unauthorized");
    await next();
    return undefined;
  });

  app.get("/budget", async (c) => c.json(await deps.usage(c.env).budget()));

  app.post(
    "/transcribe",
    bodyLimit({
      maxSize: MAX_AUDIO_BYTES,
      onError: (c) => c.json({ error: "audio_too_large" satisfies ApiErrorCode }, 413),
    }),
    async (c) => {
      const contentType = c.req.header("Content-Type") ?? "";
      if (!contentType.startsWith("audio/")) return fail(c, 415, "unsupported_media_type");
      const language = TranscribeLanguage.safeParse(c.req.query("language") ?? "fr");
      if (!language.success) return fail(c, 400, "unsupported_language");

      const audio = await c.req.arrayBuffer();
      if (audio.byteLength === 0) return fail(c, 400, "empty_audio");

      const usage = deps.usage(c.env);
      const reservation = await usage.reserveTranscription();
      if (!reservation.ok) return refuse(c, reservation);

      try {
        // The audio only lives in memory for this request (F-12, NF-04).
        const transcript = await deps
          .speechToText(c.env)
          .transcribe(audio, { language: language.data });
        await usage.recordTranscription(transcript.durationMs ?? 0);
        return c.json(transcript);
      } catch (error) {
        logError("/transcribe", error);
        return fail(c, 502, "transcription_failed");
      }
    },
  );

  app.post("/evaluate", async (c) => {
    const model = c.env.EVALUATE_MODEL ?? "";
    const fallbackModel = c.env.EVALUATE_FALLBACK_MODEL ?? "";
    if (!c.env.ANTHROPIC_API_KEY || !isPriced(model) || !isPriced(fallbackModel)) {
      return fail(c, 500, "server_misconfigured");
    }
    const parsed = EvaluateRequest.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return fail(c, 400, "invalid_request");

    const usage = deps.usage(c.env);
    const reservation = await usage.reserveClaudeCall();
    if (!reservation.ok) return refuse(c, reservation);

    // Flash drills and productions have different outputs; the stream only needs the shared shape.
    const prompt = buildEvaluatePrompt(parsed.data) as BuiltPrompt<EvaluateDone["evaluation"]>;
    const llm = deps.llm(c.env);

    return streamSSE(c, async (stream) => {
      // Writes after the client left must not stop the loop: the cost still has to be recorded.
      const send = async (event: string, data: unknown) => {
        if (stream.aborted) return;
        await stream.writeSSE({ event, data: JSON.stringify(data) }).catch(() => undefined);
      };
      try {
        // prompts.md rule 2: validate the output, start over once if it is invalid.
        for (let attempt = 1; attempt <= 2; attempt++) {
          if (attempt > 1) await send("retry", { reason: "invalid_output" });
          let text = "";
          let servedBy = model;
          for await (const event of llm.stream(prompt, { model, fallbackModel })) {
            if (event.type === "text") {
              text += event.text;
              await send("delta", { text: event.text });
            } else {
              servedBy = event.model;
              await usage.recordClaudeCost(costMicroUsd(event.usage));
            }
          }
          const evaluation = validOutput(prompt, text);
          if (evaluation) {
            await send("done", {
              evaluation,
              promptVersion: prompt.id,
              rubricVersion: prompt.rubricVersion,
              model: servedBy,
            } satisfies EvaluateDone);
            return;
          }
          console.error(JSON.stringify({ route: "/evaluate", error: "invalid_output", attempt }));
        }
        await send("error", { error: "evaluation_failed" satisfies ApiErrorCode });
      } catch (error) {
        logError("/evaluate", error);
        await send("error", { error: "evaluation_failed" satisfies ApiErrorCode });
      }
    });
  });

  // F-52: daily reminder by Web Push. The server keeps only the subscription and the time.
  app.on(["PUT", "POST", "DELETE"], ["/reminder", "/reminder/*"], async (c, next) => {
    const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = c.env;
    if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY || !VAPID_SUBJECT) {
      return fail(c, 500, "server_misconfigured");
    }
    await next();
    return undefined;
  });

  app.put("/reminder", async (c) => {
    const parsed = SetReminderRequest.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return fail(c, 400, "invalid_request");
    const { subscription, time } = parsed.data;
    const reminder = await deps.reminders(c.env, subscription.endpoint);
    return scheduled(c, await reminder.setDaily(subscription, time));
  });

  app.post("/reminder/test", async (c) => {
    const parsed = TestReminderRequest.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return fail(c, 400, "invalid_request");
    const reminder = await deps.reminders(c.env, parsed.data.subscription.endpoint);
    return scheduled(c, await reminder.scheduleTest(parsed.data.subscription));
  });

  app.delete("/reminder", async (c) => {
    const parsed = DeleteReminderRequest.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return fail(c, 400, "invalid_request");
    await (await deps.reminders(c.env, parsed.data.endpoint)).clear();
    return c.body(null, 204);
  });

  return app;
}

function scheduled(c: AppContext, { nextAt }: { nextAt: number }) {
  return c.json({ nextAt: new Date(nextAt).toISOString() } satisfies ReminderScheduled);
}

/** Parses the model's JSON and runs the schema and the prompt's own checks. */
function validOutput<T>(prompt: BuiltPrompt<T>, text: string): T | null {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return null;
  }
  const parsed = prompt.outputSchema.safeParse(json);
  if (!parsed.success) return null;
  const output = prompt.normalize(parsed.data);
  return prompt.check(output).length === 0 ? output : null;
}

function fail(c: AppContext, status: 400 | 401 | 413 | 415 | 500 | 502, error: ApiErrorCode) {
  return c.json({ error }, status);
}

function refuse(c: AppContext, refusal: QuotaRefusal) {
  return c.json({ error: refusal.error, resetsOn: refusal.resetsOn } satisfies QuotaRefusal, 429);
}

function allowedOrigins(env: Bindings): string[] {
  return (env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

// Provider errors describe the request (a bad parameter, an overloaded model), never the
// learner's text, so their status and message can be logged without breaking NF-04.
function logError(route: string, error: unknown) {
  const details =
    error instanceof Anthropic.APIError
      ? {
          status: error.status as number | undefined,
          type: errorType(error.error),
          message: error.message.slice(0, 300),
        }
      : {};
  console.error(
    JSON.stringify({ route, error: error instanceof Error ? error.name : "unknown", ...details }),
  );
}

function errorType(body: unknown): string | null {
  if (typeof body !== "object" || body === null || !("error" in body)) return null;
  const inner: unknown = body.error;
  return typeof inner === "object" &&
    inner !== null &&
    "type" in inner &&
    typeof inner.type === "string"
    ? inner.type
    : null;
}

// Constant-time comparison of two secrets, by hashing them to the same length first.
async function safeEqual(a: string, b: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const [hashA, hashB] = await Promise.all(
    [a, b].map((value) => crypto.subtle.digest("SHA-256", encoder.encode(value))),
  );
  const x = new Uint8Array(hashA ?? new ArrayBuffer(0));
  const y = new Uint8Array(hashB ?? new ArrayBuffer(0));
  let diff = x.length ^ y.length;
  for (let i = 0; i < x.length; i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}
