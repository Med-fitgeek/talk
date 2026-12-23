import {
  AnonymizeDone,
  type AnonymizeRequest,
  EvaluateDelta,
  EvaluateDone,
  type EvaluateRequest,
  GenerateDone,
  type GenerateRequest,
  JouteDone,
  type JouteRequest,
  type PushSubscriptionJson,
  ReminderScheduled,
  Transcript,
} from "@talk/shared";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    /** Set on quota refusals (HTTP 429). */
    readonly resetsOn: string | null = null,
  ) {
    super(`API error ${String(status)}: ${code}`);
    this.name = "ApiError";
  }
}

export interface EvaluateHandlers {
  /** A piece of the evaluation's JSON text, to show it while it arrives (NF-01). */
  onDelta?: (text: string) => void;
  /** The first output was invalid; the evaluation starts over and the preview must be reset. */
  onRetry?: () => void;
}

export interface ApiConfig {
  baseUrl: string;
  token: string;
  fetch?: typeof fetch;
}

export function createApiClient({ baseUrl, token, fetch: fetchImpl = fetch }: ApiConfig) {
  async function sendJson(method: string, path: string, body: unknown): Promise<Response> {
    const res = await fetchImpl(`${baseUrl}${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw await apiError(res);
    return res;
  }

  return {
    /** F-52: daily reminder at "HH:mm", Europe/Paris. */
    async setReminder(
      subscription: PushSubscriptionJson,
      time: string,
    ): Promise<ReminderScheduled> {
      const res = await sendJson("PUT", "/reminder", { subscription, time });
      return ReminderScheduled.parse(await res.json());
    },
    async testReminder(subscription: PushSubscriptionJson): Promise<ReminderScheduled> {
      const res = await sendJson("POST", "/reminder/test", { subscription });
      return ReminderScheduled.parse(await res.json());
    },
    async deleteReminder(endpoint: string): Promise<void> {
      await sendJson("DELETE", "/reminder", { endpoint });
    },
    async transcribe(audio: Blob): Promise<Transcript> {
      const res = await fetchImpl(`${baseUrl}/transcribe?language=fr`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": audio.type || "audio/webm" },
        body: audio,
      });
      if (!res.ok) throw await apiError(res);
      return Transcript.parse(await res.json());
    },
    /** POST /evaluate: streams the evaluation, resolves with the validated one (F-60). */
    async evaluate(
      request: EvaluateRequest,
      handlers: EvaluateHandlers = {},
    ): Promise<EvaluateDone> {
      const res = await sendJson("POST", "/evaluate", request);
      return EvaluateDone.parse(await doneOf(res, handlers));
    },
    /** POST /anonymize: the anonymized version of a notebook entry, to validate (F-23). */
    async anonymize(request: AnonymizeRequest): Promise<AnonymizeDone> {
      const res = await sendJson("POST", "/anonymize", request);
      return AnonymizeDone.parse(await doneOf(res, {}));
    },
    /** POST /generate: variants of a validated entry. */
    async generate(request: GenerateRequest): Promise<GenerateDone> {
      const res = await sendJson("POST", "/generate", request);
      return GenerateDone.parse(await doneOf(res, {}));
    },
    /** POST /joute: the character's next line, or the debrief after the last answer (F-21). */
    async joute(request: JouteRequest, handlers: EvaluateHandlers = {}): Promise<JouteDone> {
      const res = await sendJson("POST", "/joute", request);
      return JouteDone.parse(await doneOf(res, handlers));
    },
  };
}

/** Passes the pieces on as they arrive; resolves with the data of the "done" event. */
async function doneOf(res: Response, handlers: EvaluateHandlers): Promise<unknown> {
  for await (const { event, data } of serverSentEvents(res)) {
    if (event === "delta") handlers.onDelta?.(EvaluateDelta.parse(JSON.parse(data)).text);
    else if (event === "retry") handlers.onRetry?.();
    else if (event === "done") return JSON.parse(data) as unknown;
    else if (event === "error") {
      const body = JSON.parse(data) as { error?: unknown };
      throw new ApiError(res.status, typeof body.error === "string" ? body.error : "unknown");
    }
  }
  throw new ApiError(res.status, "evaluation_failed");
}

export type ApiClient = ReturnType<typeof createApiClient>;

/** The events of a text/event-stream body, as they arrive. */
async function* serverSentEvents(res: Response): AsyncGenerator<{ event: string; data: string }> {
  if (!res.body) return;
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value.replaceAll("\r\n", "\n");
    let end = buffer.indexOf("\n\n");
    while (end !== -1) {
      const block = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      let event = "message";
      const data: string[] = [];
      for (const line of block.split("\n")) {
        if (line.startsWith("event:")) event = line.slice(6).trim();
        else if (line.startsWith("data:")) data.push(line.slice(5).replace(/^ /, ""));
      }
      if (data.length > 0) yield { event, data: data.join("\n") };
      end = buffer.indexOf("\n\n");
    }
  }
}

async function apiError(res: Response): Promise<ApiError> {
  const body = (await res.json().catch(() => ({}))) as { error?: unknown; resetsOn?: unknown };
  return new ApiError(
    res.status,
    typeof body.error === "string" ? body.error : "unknown",
    typeof body.resetsOn === "string" ? body.resetsOn : null,
  );
}

export const api = createApiClient({
  baseUrl: import.meta.env.VITE_API_URL,
  token: import.meta.env.VITE_APP_TOKEN,
});
