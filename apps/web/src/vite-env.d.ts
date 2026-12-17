interface ImportMetaEnv {
  /** Base URL of the API Worker, without trailing slash. */
  readonly VITE_API_URL: string;
  /** App token sent to the API (NF-03, v1: shipped in the client bundle). */
  readonly VITE_APP_TOKEN: string;
  /** Public half of the VAPID key pair (F-52). */
  readonly VITE_VAPID_PUBLIC_KEY: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare module "virtual:corpus" {
  import type { CorpusEntry } from "@talk/shared";
  /** Validated corpus items, embedded at build time (ADR 0005). */
  const corpus: CorpusEntry[];
  export default corpus;
}
