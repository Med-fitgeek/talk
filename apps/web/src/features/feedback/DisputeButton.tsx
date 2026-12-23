// F-62: marks an evaluation as unfair, and unmarks it. It changes nothing else.
import { useState } from "react";

import { messages } from "../../i18n/index.ts";

const t = messages.dispute;

export function DisputeButton({
  initial = false,
  onChange,
}: {
  initial?: boolean;
  onChange: (disputed: boolean) => void;
}) {
  const [disputed, setDisputed] = useState(initial);
  return (
    <div className="dispute">
      <button
        type="button"
        className="button button-secondary"
        aria-pressed={disputed}
        onClick={() => {
          setDisputed(!disputed);
          onChange(!disputed);
        }}
      >
        {t.unfair}
      </button>
      {disputed && <p className="hint">{t.marked}</p>}
    </div>
  );
}
