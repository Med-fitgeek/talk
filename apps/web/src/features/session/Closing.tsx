import { type SummaryCriterion, summarizeSession } from "@talk/engine";
import type { Attempt, Session } from "@talk/shared";
import { useEffect, useState } from "react";

import { messages } from "../../i18n/index.ts";
import type { Store } from "../../storage/index.ts";

const t = messages.session;

/** "Clôture" (pedagogy.md), computed on the device from the session's own attempts. */
export function Closing({
  session,
  store,
  revision,
  onOpenPath,
}: {
  session: Session;
  store: Pick<Store, "listAttempts">;
  /** Changes when an evaluation arrives late, so that the summary is read again. */
  revision: number;
  onOpenPath: () => void;
}) {
  const [attempts, setAttempts] = useState<Attempt[] | null>(null);
  useEffect(() => {
    void store.listAttempts().then((all) => {
      setAttempts(all.filter((attempt) => session.attemptIds.includes(attempt.id)));
    });
  }, [store, session, revision]);

  if (!attempts) return null;
  const { done, strength, weakness } = summarizeSession(session.plan, attempts);
  const lines = [
    done.cards > 0 && t.doneCards(done.cards),
    done.talks > 0 && t.doneTalks(done.talks),
    done.productions > 0 && t.doneProductions(done.productions),
    done.drills > 0 && t.doneDrills(done.drills),
    done.joutes > 0 && t.doneJoutes(done.joutes),
  ].filter((line) => line !== false);

  return (
    <section className="card" aria-labelledby="session-title">
      <h2 id="session-title">{t.title}</h2>
      <p role="status">{t.finished}</p>
      {lines.length > 0 && (
        <>
          <h3>{t.done}</h3>
          <ul>
            {lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </>
      )}
      {strength && (
        <>
          <h3>{t.strength}</h3>
          <p>{criterionName(strength)}</p>
        </>
      )}
      {weakness && (
        <>
          <h3>{t.weakness}</h3>
          <p>{criterionName(weakness)}</p>
          <p>{weakness.improvement}</p>
        </>
      )}
      <button type="button" className="button" onClick={onOpenPath}>
        {t.toPath}
      </button>
    </section>
  );
}

function criterionName({ rubricVersion, criterion }: SummaryCriterion): string {
  const labels: Readonly<Record<string, string>> = messages.feedback.criteria;
  return t.criterion(labels[criterion] ?? criterion, t.rubrics[rubricVersion]);
}
