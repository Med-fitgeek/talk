import { DexieStore, TalkDatabase } from "./dexie-store.ts";
import type { Store } from "./store.ts";

export type { Store } from "./store.ts";
export { requestPersistentStorage } from "./dexie-store.ts";

/** The app's store. Tests build their own DexieStore over a separate database. */
export const store: Store = new DexieStore(new TalkDatabase());
