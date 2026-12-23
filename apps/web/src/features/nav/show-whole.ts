import type { FocusEvent } from "react";

/** A pill reached by the keyboard is brought whole into its scrolling row. */
export function showWhole({ currentTarget }: FocusEvent<HTMLElement>) {
  // jsdom has no scrolling.
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  currentTarget.scrollIntoView?.({ inline: "nearest", block: "nearest" });
}
