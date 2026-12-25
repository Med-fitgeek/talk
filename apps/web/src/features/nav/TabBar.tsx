import type { CSSProperties } from "react";

import { messages } from "../../i18n/index.ts";

export const VIEWS = ["today", "path", "progress", "settings"] as const;
export type View = (typeof VIEWS)[number];

// Line icons: a house, a winding path, three columns of growing height, two sliders.
const ICONS: Record<View, string> = {
  today: "M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z",
  path: "M6 20c8 0 12-3 6-8S10 4 18 4M4.5 20h.1M19.5 4h.1",
  progress: "M5 20v-6M12 20V9M19 20V4",
  settings: "M4 8h10M18 8h2M4 16h2M10 16h10M14 6v4M6 14v4",
};

export function TabBar({ view, onOpen }: { view: View; onOpen: (target: View) => void }) {
  return (
    <nav className="tab-bar" aria-label={messages.nav.label}>
      <span
        className="tab-line"
        style={{ "--tab": VIEWS.indexOf(view) } as CSSProperties}
        aria-hidden="true"
      />
      {VIEWS.map((target) => (
        <button
          key={target}
          type="button"
          aria-current={view === target ? "page" : undefined}
          onClick={() => {
            onOpen(target);
          }}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d={ICONS[target]} />
          </svg>
          {messages.nav[target]}
        </button>
      ))}
    </nav>
  );
}
