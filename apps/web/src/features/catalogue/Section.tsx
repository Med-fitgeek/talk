import type { ReactNode } from "react";

/** A part of a sheet: folded under its title in a step's panel, laid out in full elsewhere. */
export function Section({
  title,
  folded = false,
  open = false,
  children,
}: {
  title: string;
  folded?: boolean;
  /** Unfolded at first. */
  open?: boolean;
  children: ReactNode;
}) {
  return folded ? (
    <details className="section" open={open}>
      <summary>{title}</summary>
      {children}
    </details>
  ) : (
    <>
      <h3>{title}</h3>
      {children}
    </>
  );
}
