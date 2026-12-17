import { defineConfig } from "@playwright/test";

const PORT = 4173;

export default defineConfig({
  testDir: "e2e",
  use: {
    baseURL: `http://localhost:${String(PORT)}`,
    // Installed Google Chrome, so no browser download is needed.
    channel: "chrome",
  },
  webServer: {
    command: `pnpm build && pnpm preview --port ${String(PORT)} --strictPort`,
    port: PORT,
    reuseExistingServer: true,
  },
});
