import { defineConfig } from "@playwright/test";

const PORT = 4173;
// Set E2E_BASE_URL to run the suite against a deployed build instead of a local preview.
const remoteUrl = process.env["E2E_BASE_URL"];

export default defineConfig({
  testDir: "e2e",
  use: {
    baseURL: remoteUrl ?? `http://localhost:${String(PORT)}`,
    // Installed Google Chrome, so no browser download is needed.
    channel: "chrome",
  },
  ...(remoteUrl
    ? {}
    : {
        webServer: {
          command: `pnpm build && pnpm preview --port ${String(PORT)} --strictPort`,
          port: PORT,
          reuseExistingServer: true,
        },
      }),
});
