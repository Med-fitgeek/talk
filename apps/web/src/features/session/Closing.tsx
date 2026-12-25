import {
  type SessionSummary,
  type SummaryCriterion,
  currentWeek,
  summarizeSession,
} from "@talk/engine";
import type { Attempt, Session } from "@talk/shared";
import { useEffect, useState } from "react";

import { messages } from "../../i18n/index.ts";
import type { Store } from "../../storage/index.ts";
import { CheckIcon } from "./CheckIcon.tsx";
import { Week } from "./HomeHeader.tsx";

const t = messages.session;

interface SummaryProps {
  session: Session;
  store: Pick<Store, "listAttempts">;
  /** Changes when an evaluation arrives late, so that the summary is read again. */
  revision: number;
  onOpenPath: () => void;
}

/** Computed on the device from the session's own attempts. */
function useSummary({ session, store, revision }: Omit<SummaryProps, "onOpenPath">) {
  const [attempts, setAttempts] = useState<Attempt[] | null>(null);
  useEffect(() => {
    void store.listAttempts().then((all) => {
      setAttempts(all.filter((attempt) => session.attemptIds.includes(attempt.id)));
    });
  }, [store, session, revision]);

  return attempts && summarizeSession(session.plan, attempts);
}

function doneLines({ done }: SessionSummary): string[] {
  return [
    done.cards > 0 && t.doneCards(done.cards),
    done.notions > 0 && t.doneNotions(done.notions),
    done.talks > 0 && t.doneTalks(done.talks),
    done.productions > 0 && t.doneProductions(done.productions),
    done.drills > 0 && t.doneDrills(done.drills),
    done.joutes > 0 && t.doneJoutes(done.joutes),
  ].filter((line) => line !== false);
}

/** "Clôture" (pedagogy.md). */
export function Closing({
  answers,
  now,
  onClose,
  onOpenPath,
  ...props
}: SummaryProps & {
  /** The times of every answer, for the week; null until read. */
  answers: readonly Date[] | null;
  now: Date;
  onClose: () => void;
}) {
  const summary = useSummary(props);
  if (!summary) return null;
  const { strength, weakness } = summary;
  const lines = doneLines(summary);

  return (
    <section className="closing" aria-labelledby="closing-title">
      <span className="done-mark" aria-hidden="true">
        <CheckIcon />
      </span>
      <h1 id="closing-title" className="page-title">
        {t.finished}
      </h1>
      {lines.length > 0 && (
        <>
          <h2 className="visually-hidden">{t.done}</h2>
          <ul className="done-lines">
            {lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </>
      )}
      {answers && <Week days={currentWeek(answers, now)} />}
      {strength && (
        <div className="tip">
          <h2>{t.strength}</h2>
          <p>{criterionName(strength)}</p>
        </div>
      )}
      {weakness && (
        <div className="card">
          <h2>{t.weakness}</h2>
          <p>{criterionName(weakness)}</p>
          <p className="hint">{weakness.improvement}</p>
        </div>
      )}
      <div className="actions">
        <button type="button" className="button" onClick={onClose}>
          {t.close}
        </button>
        <button type="button" className="button button-secondary" onClick={onOpenPath}>
          {t.toPath}
        </button>
      </div>
    </section>
  );
}

/** The card "Session du jour" once the day's session is over. */
export function FinishedCard({
  onOpenSummary,
  onOpenPath,
  ...props
}: SummaryProps & { onOpenSummary: () => void }) {
  const summary = useSummary(props);
  if (!summary) return null;
  const { strength } = summary;
  return (
    <section className="card" aria-labelledby="session-title">
      <h2 id="session-title">{t.title}</h2>
      <p role="status">{t.finished}</p>
      <div className="rows">
        <button type="button" onClick={onOpenSummary}>
          <span>{t.summary}</span>
          <small>
            {strength ? t.strengthLine(criterionName(strength)) : doneLines(summary).join(", ")}
          </small>
        </button>
        <button type="button" onClick={onOpenPath}>
          <span>{t.toPath}</span>
          <small>{t.toPathDetail}</small>
        </button>
      </div>
    </section>
  );
}

function criterionName({ rubricVersion, criterion }: SummaryCriterion): string {
  const labels: Readonly<Record<string, string>> = messages.feedback.criteria;
  return t.criterion(labels[criterion] ?? criterion, t.rubrics[rubricVersion]);
}
