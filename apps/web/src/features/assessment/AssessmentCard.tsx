// What the home screen says about the tests (ADR 0012): offered, never blocking.
import type { AssessmentProposal } from "@talk/engine";

import { messages } from "../../i18n/index.ts";
import { Icon } from "../exercise/Icon.tsx";

const t = messages.assessment.proposal;

export function AssessmentCard({
  proposal,
  onOpen,
  compact = false,
}: {
  /** One quiet row, under the day's session. */
  compact?: boolean;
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
  if (compact) {
    return (
      <button type="button" className="row shortcut" onClick={onOpen}>
        <span className="glyph" aria-hidden="true">
          <Icon name="route" />
        </span>
        <span className="row-body">
          <span className="row-name">{button}</span> <span className="row-detail">{text}</span>
        </span>
        <Icon name="next" />
      </button>
    );
  }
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
