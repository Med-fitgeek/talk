import { useEffect } from "react";

/** A new step of an exercise is read from its start, not from where "Valider" was. */
export function useStartAtTop(step: unknown) {
  useEffect(() => {
    document.documentElement.scrollTop = 0;
  }, [step]);
}
