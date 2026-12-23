// An empty or failed exercise: icon, title, sentence, one action (design.md section 4).
import type { ReactNode } from "react";

import { Icon, type IconName } from "./Icon.tsx";

export function StateView({
  icon,
  title,
  alert = false,
  message,
  children,
}: {
  icon: IconName;
  title?: string;
  /** Announced at once. */
  alert?: boolean;
  message: string;
  /** The action. */
  children?: ReactNode;
}) {
  return (
    <div className="state">
      <span className="state-icon">
        <Icon name={icon} />
      </span>
      {title !== undefined && <h2>{title}</h2>}
      <p role={alert ? "alert" : undefined}>{message}</p>
      {children}
    </div>
  );
}
