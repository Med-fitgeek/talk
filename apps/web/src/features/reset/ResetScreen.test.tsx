import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

import { messages } from "../../i18n/index.ts";
import { ResetScreen } from "./ResetScreen.tsx";

const t = messages.reset;

describe("ResetScreen (F-45)", () => {
  function open() {
    const store = {
      exportData: vi.fn(),
      resetProgress: vi.fn(() => Promise.resolve({} as never)),
    };
    const reload = vi.fn();
    render(<ResetScreen store={store} reload={reload} />);
    return { store, reload };
  }

  test("announces the reset and offers the export before anything is erased", () => {
    const { store } = open();
    expect(screen.getByText(t.intro)).toBeDefined();
    expect(screen.getByRole("button", { name: t.export })).toBeDefined();
    expect(store.resetProgress).not.toHaveBeenCalled();
  });

  test("erases only once confirmed", async () => {
    const { store, reload } = open();
    fireEvent.click(screen.getByRole("button", { name: t.start }));
    fireEvent.click(screen.getByRole("button", { name: t.cancel }));
    expect(store.resetProgress).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: t.start }));
    fireEvent.click(screen.getByRole("button", { name: t.erase }));
    await waitFor(() => {
      expect(reload).toHaveBeenCalled();
    });
    expect(store.resetProgress).toHaveBeenCalledOnce();
  });
});
