// The card "Session du jour" before it is started or while it waits to be resumed.
import { isStepDone } from "@talk/engine";
import type { SessionPlan, SessionStep } from "@talk/shared";

import { messages } from "../../i18n/index.ts";
import { Icon } from "../exercise/Icon.tsx";
import { CheckIcon } from "./CheckIcon.tsx";

const t = messages.session;

export function SessionCard({
  plan,
  resumed,
  minutes,
  online,
  disabled,
  onStart,
  notionName = null,
}: {
  /** The notion the plan brings, to name the day. */
  notionName?: string | null;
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
  const headline = headlineOf(steps, notionName) ?? t.reviewsTitle;
  return (
    <section className="hero" aria-labelledby="session-title">
      <h2 id="session-title" className="overline">
        {t.overline(online ? t.title : t.reviewsTitle, online && !resumed ? minutes : null)}
      </h2>
      <p className="hero-title">{headline}</p>
      <p className="hero-detail">
        {/* One step alone is already named by the headline. */}
        {resumed
          ? // The closing is the last step.
            t.progress(planned.filter(isStepDone).length, planned.length + 1)
          : steps.length > 1 && steps.map((step) => t.steps[stepName(step)]).join(" · ")}
      </p>
      {!online && <p className="hero-detail">{t.offline}</p>}
      <button type="button" className="button" disabled={disabled} onClick={onStart}>
        <Icon name="play" />
        {resumed ? t.resume : t.start}
      </button>
      <details>
        <summary>{t.details}</summary>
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
      </details>
    </section>
  );
}

/** What the day is about, in a few words: the new notion, then what follows it. */
function headlineOf(steps: readonly SessionStep[], notionName: string | null): string | null {
  const parts = steps
    .filter((step) => step.kind !== "notion" || notionName === null)
    .map(content)
    .filter((part) => part !== "");
  // What there is most to say about comes last in the plan: the repartie.
  const next = parts.at(-1) ?? null;
  if (notionName !== null) return t.headline(notionName, next);
  const [first] = parts;
  if (first === undefined) return null;
  return t.headline(first, parts.length > 1 ? next : null);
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
      <span className="timeline-mark">{done ? <CheckIcon /> : number}</span>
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
