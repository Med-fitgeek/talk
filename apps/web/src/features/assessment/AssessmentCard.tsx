// What the home screen says about the tests (ADR 0012): offered, never blocking.
import type { AssessmentProposal } from "@talk/engine";

import { messages } from "../../i18n/index.ts";

const t = messages.assessment.proposal;

export function AssessmentCard({
  proposal,
  onOpen,
}: {
  proposal: AssessmentProposal;
  onOpen: () => void;
}) {
  if (proposal.status === "none") return null;
  const [title, text, button] =
    proposal.status === "resume"
      ? [t.resumeTitle, t.resume, t.resumeButton]
      : proposal.status === "results"
        ? [t.resultsTitle, t.results, t.resultsButton]
        : proposal.kind === "baseline"
          ? [t.baselineTitle, t.baseline, t.startBaseline]
          : [t.monthlyTitle, t.monthly, t.startMonthly];
  return (
    <section className="card" aria-labelledby="proposal-title">
      <h2 id="proposal-title">{title}</h2>
      <p>{text}</p>
      <button type="button" className="button button-secondary" onClick={onOpen}>
        {button}
      </button>
    </section>
  );
}
