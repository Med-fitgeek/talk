/** French spaces its punctuation: that space must not let a mark fall alone onto the next line. */
export const tie = (text: string) =>
  text.replace(/« /g, "«\u00a0").replace(/ ([?!:;»])/g, "\u00a0$1");
