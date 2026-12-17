import { Transcript } from "@talk/shared";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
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
      if (!res.ok) throw new ApiError(res.status, await errorCode(res));
      return Transcript.parse(await res.json());
    },
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;

async function errorCode(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { error?: unknown };
    return typeof body.error === "string" ? body.error : "unknown";
  } catch {
    return "unknown";
  }
}

export const api = createApiClient({
  baseUrl: import.meta.env.VITE_API_URL,
  token: import.meta.env.VITE_APP_TOKEN,
});
