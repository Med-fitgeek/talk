import type { Joute } from "@talk/engine";

import { messages } from "../../i18n/index.ts";

const t = messages.joute;

/** The turns already played, as bubbles. */
export function Chat({ name, exchanges }: { name: string; exchanges: Joute["exchanges"] }) {
  return (
    <ol className="chat" aria-label={t.history}>
      {exchanges.flatMap((exchange, i) => [
        <li key={`them-${String(i)}`} className="them">
          <span className="visually-hidden">{name} : </span>
          {exchange.line}
        </li>,
        exchange.answer === null ? null : (
          <li key={`me-${String(i)}`} className="me">
            <span className="visually-hidden">{t.you} : </span>
            {exchange.answer === "" ? messages.attempt.noAnswer : exchange.answer}
          </li>
        ),
      ])}
    </ol>
  );
}
