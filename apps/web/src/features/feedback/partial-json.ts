// The evaluation streams as JSON text (POST /evaluate "delta" events). To show it while it arrives
// (NF-01), the text read so far is closed and parsed. Only a preview: the "done" event carries
// the validated evaluation.

/** How far back to cut an unfinished key or literal before giving up. */
const MAX_TRIMS = 100;

/** The value of a JSON text that may be cut anywhere, as far as it can be read; undefined if none. */
export function parsePartialJson(text: string): unknown {
  for (let end = text.length; end > 0 && text.length - end <= MAX_TRIMS; end--) {
    const prefix = text.slice(0, end);
    try {
      return JSON.parse(prefix + closers(prefix)) as unknown;
    } catch {
      // An unfinished key, literal or trailing comma: cut one more character.
    }
  }
  return undefined;
}

/** The characters that close the strings, objects and arrays left open at the end of `text`. */
function closers(text: string): string {
  const open: string[] = [];
  let inString = false;
  let escaped = false;
  for (const char of text) {
    if (inString) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === '"') inString = false;
    } else if (char === '"') inString = true;
    else if (char === "{") open.push("}");
    else if (char === "[") open.push("]");
    else if (char === "}" || char === "]") open.pop();
  }
  return (inString ? '"' : "") + open.reverse().join("");
}
