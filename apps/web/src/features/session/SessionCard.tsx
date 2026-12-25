// The card "Session du jour" before it is started or while it waits to be resumed.
import { isStepDone } from "@talk/engine";
import type { SessionPlan, SessionStep } from "@talk/shared";

import { messages } from "../../i18n/index.ts";
import { Roman } from "../antique/Roman.tsx";
import { CheckIcon } from "./CheckIcon.tsx";

const t = messages.session;

export function SessionCard({
  plan,
  resumed,
  minutes,
  online,
  disabled,
  onStart,
}: {
  plan: SessionPlan;
  /** Under way: what is done shows. */
  resumed: boolean;
  minutes: number;
  online: boolean;
  disabled: boolean;
  onStart: () => void;
}) {
  // A step whose notion was discovered in the path since has nothing to show.
  const planned = plan.steps.filter((step) => {
    if (step.kind === "warmup") return step.cards.length > 0 || step.newItem !== null;
    return step.kind !== "notion" || step.count > 0;
  });
  // Offline, only the reviews and the start of a notion are done.
  const steps = online
    ? planned
    : planned.filter((step) => step.kind === "warmup" || step.kind === "notion");
  return (
    <section className="card hero" aria-labelledby="session-title">
      <h2 id="session-title">{online ? t.title : t.reviewsTitle}</h2>
      {resumed ? (
        // The closing is the last step.
        <p>{t.progress(planned.filter(isStepDone).length, planned.length + 1)}</p>
      ) : (
        online && <p>{t.duration(minutes)}</p>
      )}
      <ol className="timeline">
        {steps.map((step, i) => {
          const done = resumed && isStepDone(step);
          return (
            <Row
              key={step.kind}
              number={i + 1}
              done={done}
              name={t.steps[stepName(step)]}
              detail={resumed ? advance(step) : content(step)}
              time={t.times[step.kind]}
            />
          );
        })}
        {online && (
          <Row
            number={steps.length + 1}
            done={false}
            name={t.closing}
            detail={t.closingDetail}
            time={t.times.closing}
          />
        )}
      </ol>
      {!online && <p className="hint">{t.offline}</p>}
      <button type="button" className="button" disabled={disabled} onClick={onStart}>
        {resumed ? t.resume : t.start}
      </button>
    </section>
  );
}

function Row({
  number,
  done,
  name,
  detail,
  time,
}: {
  number: number;
  done: boolean;
  name: string;
  detail: string;
  time: string;
}) {
  return (
    <li data-done={done}>
      <span className="timeline-mark">{done ? <CheckIcon /> : <Roman value={number} />}</span>
      <span className="timeline-body">
        <span className="timeline-name">{name}</span>
        {done && <span className="visually-hidden">, {t.stepDone}</span>}
        <small>{detail}</small>
      </span>
      <small className="timeline-time">{time}</small>
    </li>
  );
}

/** What a step will be made of. */
function content(step: SessionStep): string {
  switch (step.kind) {
    case "warmup":
      return [step.cards.length > 0 && t.due(step.cards.length), step.newItem && t.newNotion]
        .filter(Boolean)
        .join(", ");
    case "production":
      return step.type === "talk" ? t.doneTalks(step.count) : t.doneProductions(step.count);
    case "repartie":
      return step.format === "joute" ? t.doneJoutes(step.count) : t.doneDrills(step.count);
    case "notion":
      return t.notionDetail;
  }
}

/** How far a step is. */
function advance(step: SessionStep): string {
  return step.kind === "warmup"
    ? t.cards(step.done.length, step.cards.length + (step.newItem?.cardTypes.length ?? 0))
    : t.units(Math.min(step.done, step.count), step.count);
}

/** The label of a step in the list of the plan. */
function stepName(step: SessionStep) {
  if (step.kind === "production") return step.type;
  return step.kind === "repartie" ? (step.format ?? step.kind) : step.kind;
}
