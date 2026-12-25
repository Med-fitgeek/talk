import { Icon } from "./Icon.tsx";

/** Starts or ends a spoken answer; its label shows under the round button. */
export function MicButton({
  label,
  onClick,
  disabled = false,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button type="button" className="mic" disabled={disabled} onClick={onClick}>
      <span className="mic-disc">
        <Icon name="mic" />
      </span>
      {label}
    </button>
  );
}
