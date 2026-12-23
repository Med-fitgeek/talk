// The panel of a step, over its path: a modal dialog, closed by its cross, its backdrop or Escape.
import { type ReactNode, useEffect, useRef } from "react";

export function StepPanel({
  labelledBy,
  onClose,
  children,
}: {
  labelledBy: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const opener = document.activeElement as HTMLElement | null;
    // jsdom has no showModal.
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (dialog.showModal) dialog.showModal();
    else dialog.open = true;
    return () => {
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      dialog.close?.();
      opener?.focus();
    };
  }, []);

  return (
    // Escape is the keyboard's way to do what a tap on the backdrop does.
    <dialog
      ref={ref}
      className="panel"
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClose={() => {
        if (!ref.current?.open) onClose();
      }}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
    >
      <div>{children}</div>
    </dialog>
  );
}
