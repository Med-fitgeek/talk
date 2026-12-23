import { Icon } from "./Icon.tsx";

/** Ends a spoken answer; its label shows under the round button. */
export function MicButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="mic" onClick={onClick}>
      <span className="mic-disc">
        <Icon name="mic" />
      </span>
      {label}
    </button>
  );
}
