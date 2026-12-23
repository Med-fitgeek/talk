import {
  FRAMEWORK_STEPS,
  type ItemStatus,
  type LevelStep,
  type PathCategory,
  type PathStep,
  type ReviewState,
  TECHNIQUE_CARD_TYPE,
} from "@talk/engine";

import { messages } from "../../i18n/index.ts";
import { FrameworkSheet } from "../catalogue/FrameworkSheet.tsx";
import { TechniqueSheet } from "../catalogue/TechniqueSheet.tsx";
import type { ExerciseChoice, Format } from "./Exercise.tsx";
import { stepName } from "./names.ts";

const t = messages.path;

const FORMATS: Record<PathCategory, readonly (readonly [Format, string])[]> = {
  repartie: [
    ["imposed", t.formats.imposed],
    ["cards", t.formats.techniqueCards],
  ],
  structuration: [
    ["talk", t.formats.talk],
    ["cards", t.formats.frameworkCard],
  ],
  vocabulaire: [
    ["cards", t.formats.wordCards],
    ["production", t.formats.production],
  ],
  figures: [
    ["cards", t.formats.figureCards],
    ["production", t.formats.guidedProduction],
  ],
};

/**
 * A step: what to understand, then the exercises. They still cover the whole category; T6.3c
 * narrows them to the step.
 */
export function StepPage({
  step,
  category,
  states,
  onTrain,
}: {
  step: PathStep;
  category: PathCategory;
  states: readonly ReviewState[];
  onTrain: (choice: ExerciseChoice) => void;
}) {
  const statusOf = (id: string, cardType: string): ItemStatus =>
    states.find((s) => s.itemId === id && s.cardType === cardType)?.status ?? "new";

  return (
    <article className="card" aria-labelledby="step-title">
      <h2 id="step-title">{stepName(step, category)}</h2>
      <p className="tag">{t.states[step.state]}</p>
      {step.kind === "technique" && (
        <>
          <Status
            labels={messages.catalogue.status}
            status={statusOf(step.id, TECHNIQUE_CARD_TYPE)}
          />
          <h3>{t.understand}</h3>
          <TechniqueSheet technique={step.item} />
        </>
      )}
      {step.kind === "framework" && (
        <>
          <Status labels={messages.frameworks.status} status={statusOf(step.id, FRAMEWORK_STEPS)} />
          <h3>{t.understand}</h3>
          <FrameworkSheet framework={step.item} />
        </>
      )}
      {step.kind === "level" && (
        <Elements step={step} module={category === "figures" ? "figures" : "vocabulaire"} />
      )}
      <h3>{t.train}</h3>
      <p className="hint">{t.trainScope}</p>
      <div className="actions">
        {FORMATS[category].map(([format, label]) => (
          <button
            key={format}
            type="button"
            className="button button-secondary"
            onClick={() => {
              onTrain({ module: category, format });
            }}
          >
            {label}
          </button>
        ))}
      </div>
    </article>
  );
}

function Status({ labels, status }: { labels: Record<ItemStatus, string>; status: ItemStatus }) {
  return (
    <p>
      <span className="label">{messages.catalogue.statusLabel} : </span>
      <span className={`badge badge-${status}`}>{labels[status]}</span>
    </p>
  );
}

/** The words or figures of a level, with each one's status, folded: a level holds up to sixty. */
function Elements({ step, module }: { step: LevelStep; module: "vocabulaire" | "figures" }) {
  const labels = module === "figures" ? messages.catalogue.status : messages.frameworks.status;
  return (
    <>
      <h3>{t.understand}</h3>
      <p>{t.levelProgress[module](step.seen, step.items.length, step.acquired)}</p>
      <details>
        <summary>{t.items(step.items.length)}</summary>
        <ul className="technique-list">
          {step.items.map(({ item, status }) => (
            <li key={item.id} className="technique-row">
              <span>{item.kind === "word" ? item.form : item.name}</span>
              <span className={`badge badge-${status}`}>{labels[status]}</span>
            </li>
          ))}
        </ul>
      </details>
    </>
  );
}
