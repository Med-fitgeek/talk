import { fileURLToPath } from "node:url";

import { corpusPlugin } from "@talk/corpus/vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { defineConfig } from "vitest/config";

// A manifest holds one colour: the light background. index.html gives the browser both themes.
const BACKGROUND_COLOR = "#ffffff";

export default defineConfig({
  plugins: [
    // ADR 0005: an invalid corpus item fails the build; only validated items are embedded.
    corpusPlugin({ contentDir: fileURLToPath(new URL("../../content", import.meta.url)) }),
    react(),
    VitePWA({
      registerType: "autoUpdate",
      // Own service worker for push notifications (F-52); Workbox still precaches the shell.
      strategies: "injectManifest",
      srcDir: "src-sw",
      filename: "sw.ts",
      // Icons, favicon and apple-touch-icon generated at build time from public/favicon.svg.
      pwaAssets: {
        // "minimal-2023" without its added margin: the icon fills the home screen tile.
        preset: {
          transparent: { sizes: [64, 192, 512], favicons: [[48, "favicon.ico"]], padding: 0 },
          // The drawing already holds in the circle a maskable icon may be cut to, and its own
          // background reaches the edges: a margin would show as a square.
          maskable: { sizes: [512], padding: 0, resizeOptions: { background: "#0e0d0b" } },
          apple: { sizes: [180], padding: 0, resizeOptions: { background: "#0e0d0b" } },
        },
        image: "public/favicon.svg",
        // It would add a single theme-color meta over the two of index.html.
        injectThemeColor: false,
      },
      manifest: {
        id: "/",
        name: "Talk",
        short_name: "Talk",
        description: "Entraînement quotidien à la repartie et à la prise de parole.",
        lang: "fr",
        dir: "ltr",
        start_url: "/",
        scope: "/",
        display: "standalone",
        theme_color: BACKGROUND_COLOR,
        background_color: BACKGROUND_COLOR,
      },
      injectManifest: {
        // The plugin adds manifest.webmanifest itself; listing it here too breaks precaching.
        globPatterns: ["**/*.{js,css,html,svg,png,ico,woff2}"],
      },
    }),
  ],
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test-setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
