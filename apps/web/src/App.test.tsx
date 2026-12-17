import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { App } from "./App.tsx";

vi.mock("virtual:pwa-register/react", () => ({
  useRegisterSW: () => ({
    needRefresh: [false, vi.fn()],
    offlineReady: [true, vi.fn()],
    updateServiceWorker: vi.fn(),
  }),
}));

test("shows the app name and the offline-ready status", () => {
  render(<App />);
  expect(screen.getByRole("heading", { level: 1, name: "Talk" })).toBeInTheDocument();
  expect(screen.getByText(/prête à fonctionner hors-ligne/)).toBeInTheDocument();
});
