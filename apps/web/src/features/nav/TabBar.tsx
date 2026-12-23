import type { ReactNode } from "react";

import { messages } from "../../i18n/index.ts";

export const VIEWS = ["today", "path", "progress", "settings"] as const;
export type View = (typeof VIEWS)[number];

const ICONS: Record<View, ReactNode> = {
  today: <path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  path: (
    <>
      <circle cx="6" cy="19" r="2.5" />
      <circle cx="18" cy="5" r="2.5" />
      <path d="M8.5 19H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.5" />
    </>
  ),
  progress: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  settings: (
    <>
      <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="8" cy="17" r="2" />
    </>
  ),
};

export function TabBar({ view, onOpen }: { view: View; onOpen: (target: View) => void }) {
  return (
    <nav className="tab-bar" aria-label={messages.nav.label}>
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
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {ICONS[target]}
          </svg>
          {messages.nav[target]}
        </button>
      ))}
    </nav>
  );
}
