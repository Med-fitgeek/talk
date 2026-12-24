import type { CSSProperties } from "react";

import { messages } from "../../i18n/index.ts";

export const VIEWS = ["today", "path", "progress", "settings"] as const;
export type View = (typeof VIEWS)[number];

// Line icons: a temple, a winding path, three columns, two sliders.
const ICONS: Record<View, string> = {
  today: "M3 8.5 12 3l9 5.5H3zM5.5 11.5v6M10 11.5v6M14 11.5v6M18.5 11.5v6M3 20.5h18",
  path: "M8 19h8a3.5 3.5 0 0 0 0-7H8a3.5 3.5 0 0 1 0-7h8M6 19h.1M18 5h.1",
  progress:
    "M2.8 13h4.4M3.8 13v7M6.2 13v7M9.8 9h4.4M10.8 9v11M13.2 9v11M16.8 4h4.4M17.8 4v16M20.2 4v16M2 20.5h20",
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
