// Each example of a lesson wears its situation: a hue and an icon, beside its written name.
import type { IconName } from "../exercise/Icon.tsx";

export interface Situation {
  hue: "family" | "friends" | "couple" | "neighbours" | "shop" | "work" | "other";
  icon: IconName;
}

const SITUATIONS: readonly (Situation & { words: RegExp })[] = [
  { words: /famille/i, hue: "family", icon: "family" },
  { words: /ami/i, hue: "friends", icon: "cup" },
  { words: /couple/i, hue: "couple", icon: "heart" },
  { words: /voisin/i, hue: "neighbours", icon: "door" },
  { words: /magasin|courses/i, hue: "shop", icon: "bag" },
  { words: /travail|bureau/i, hue: "work", icon: "work" },
];

export function situationOf(label: string): Situation {
  const found = SITUATIONS.find(({ words }) => words.test(label));
  return found ? { hue: found.hue, icon: found.icon } : { hue: "other", icon: "duel" };
}
