import { messages } from "../../i18n/index.ts";
import { tie } from "../exercise/tie.ts";

/** A line and the reply to it, as two bubbles (maquettes/lecon/fiche-et-exemples.html). */
export function Exchange({ line, reply, you }: { line: string; reply: string; you?: boolean }) {
  return (
    <div className="exchange">
      <p className="bubble bubble-them">{tie(line)}</p>
      {you && <p className="bubble-who">{messages.notion.you}</p>}
      <p className="bubble bubble-me">{tie(reply)}</p>
    </div>
  );
}
