/** French spaces its punctuation: that space must not let a mark fall alone onto the next line. */
export const tie = (text: string) =>
  text.replace(/« /g, "«\u00a0").replace(/ ([?!:;»])/g, "\u00a0$1");

/**
 * A lesson's quote for the pull-quote, which adds its own marks: a text already between marks
 * loses them, and a dialogue, which has marks inside, gets none around it.
 */
export function quotation(source: string): { text: string; marked: boolean } {
  const bare = /^«\s*([^«»]*?)\s*»$/.exec(source)?.[1];
  return bare === undefined
    ? { text: source, marked: !source.includes("«") }
    : { text: bare, marked: true };
}
