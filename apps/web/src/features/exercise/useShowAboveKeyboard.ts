import { type RefObject, useEffect } from "react";

/**
 * While an answer is typed, keeps the exercise at the top of the screen, so that what is read,
 * the field and "Valider" stay above a phone's keyboard.
 */
export function useShowAboveKeyboard(element: RefObject<HTMLElement | null>, active: boolean) {
  useEffect(() => {
    if (!active) return;
    // jsdom has neither scrolling nor a visual viewport.
    const show = () => {
      const target = element.current?.closest(".exercise") ?? element.current;
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      target?.scrollIntoView?.({ block: "start" });
    };
    const viewport = window.visualViewport as VisualViewport | null | undefined;
    show();
    viewport?.addEventListener("resize", show);
    return () => {
      viewport?.removeEventListener("resize", show);
    };
  }, [element, active]);
}
