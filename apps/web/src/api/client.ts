import { Transcript } from "@talk/shared";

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

export interface ApiConfig {
  baseUrl: string;
  token: string;
  fetch?: typeof fetch;
}

export function createApiClient({ baseUrl, token, fetch: fetchImpl = fetch }: ApiConfig) {
  return {
    async transcribe(audio: Blob): Promise<Transcript> {
      const res = await fetchImpl(`${baseUrl}/transcribe?language=fr`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": audio.type || "audio/webm" },
        body: audio,
      });
      if (!res.ok) throw await apiError(res);
      return Transcript.parse(await res.json());
    },
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;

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
