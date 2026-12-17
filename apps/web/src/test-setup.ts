import "@testing-library/jest-dom/vitest";
// jsdom has no IndexedDB; Dexie runs on this in-memory implementation in tests.
import "fake-indexeddb/auto";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Vitest runs without globals, so Testing Library cannot register its own cleanup.
afterEach(cleanup);
