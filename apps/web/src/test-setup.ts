import "@testing-library/jest-dom/vitest";
// jsdom has no IndexedDB; Dexie runs on this in-memory implementation in tests.
import "fake-indexeddb/auto";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// Vitest runs without globals, so Testing Library cannot register its own cleanup.
afterEach(cleanup);

// jsdom does not scroll.
window.scrollTo = vi.fn();

// Vitest cannot read a jsdom Blob to build its address; the replay (ADR 0020) only needs one.
if (typeof URL.createObjectURL === "function") {
  URL.createObjectURL = () => "blob:test";
  URL.revokeObjectURL = () => undefined;
}
