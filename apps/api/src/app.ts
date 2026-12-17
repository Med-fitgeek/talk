import { MAX_AUDIO_BYTES, TranscribeLanguage } from "@talk/shared";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";

import type { SpeechToText } from "./speech-to-text.ts";

export interface Bindings {
  AI: Ai;
  /** Secret shared with the web app (NF-03). */
  APP_TOKEN?: string;
  /** Comma-separated origins allowed by CORS. */
  ALLOWED_ORIGINS?: string;
}

export interface Dependencies {
  speechToText: (env: Bindings) => SpeechToText;
}

export function createApp(deps: Dependencies) {
  const app = new Hono<{ Bindings: Bindings }>();

  // NF-04: log request metadata only, never bodies or transcripts.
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
      allowMethods: ["GET", "POST", "OPTIONS"],
      allowHeaders: ["Authorization", "Content-Type"],
      maxAge: 86400,
    }),
  );

  app.get("/health", (c) => c.json({ ok: true }));

  app.use("/transcribe", async (c, next) => {
    const token = c.env.APP_TOKEN;
    if (!token) return c.json({ error: "server_misconfigured" }, 500);
    const header = c.req.header("Authorization") ?? "";
    const provided = header.startsWith("Bearer ") ? header.slice("Bearer ".length) : "";
    if (!(await safeEqual(provided, token))) return c.json({ error: "unauthorized" }, 401);
    await next();
    return undefined;
  });

  app.post(
    "/transcribe",
    bodyLimit({
      maxSize: MAX_AUDIO_BYTES,
      onError: (c) => c.json({ error: "audio_too_large" }, 413),
    }),
    async (c) => {
      const contentType = c.req.header("Content-Type") ?? "";
      if (!contentType.startsWith("audio/")) {
        return c.json({ error: "unsupported_media_type" }, 415);
      }
      const language = TranscribeLanguage.safeParse(c.req.query("language") ?? "fr");
      if (!language.success) return c.json({ error: "unsupported_language" }, 400);

      const audio = await c.req.arrayBuffer();
      if (audio.byteLength === 0) return c.json({ error: "empty_audio" }, 400);

      try {
        // The audio only lives in memory for this request (F-12, NF-04).
        const transcript = await deps
          .speechToText(c.env)
          .transcribe(audio, { language: language.data });
        return c.json(transcript);
      } catch (error) {
        console.error(JSON.stringify({ route: "/transcribe", error: errorName(error) }));
        return c.json({ error: "transcription_failed" }, 502);
      }
    },
  );

  return app;
}

function allowedOrigins(env: Bindings): string[] {
  return (env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function errorName(error: unknown): string {
  return error instanceof Error ? error.name : "unknown";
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
