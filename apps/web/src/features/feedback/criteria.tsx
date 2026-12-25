// The rubric as the learner sees it, shared by the exercises graded by Claude (F-60, F-61).
import { type ReactNode, useId, useState } from "react";

import { messages } from "../../i18n/index.ts";

const t = messages.feedback;
const SCORES = [0, 1, 2, 3] as const;
export type CriterionLabel = keyof typeof t.criteria;

/** F-61: optional self-evaluation on the same rubric, before the evaluation is shown. */
export function SelfRating<Key extends CriterionLabel>({
  criteria,
  scores,
  onChange,
  onSubmit,
  onSkip,
  labels,
}: {
  /** Names that replace the rubric's, such as "Figure" for an imposed figure. */
  labels?: Partial<Record<Key, string>> | undefined;
  criteria: readonly Key[];
  scores: Partial<Record<Key, number>>;
  onChange: (key: Key, score: number) => void;
  onSubmit: () => void;
  onSkip: () => void;
}) {
  // Two exercises can be on screen: their radio groups must not be shared.
  const id = useId();
  const complete = criteria.every((key) => scores[key] !== undefined);
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <div className="actions foot">
        <button type="button" className="button" onClick={onSkip}>
          {t.seeFeedback}
        </button>
        <button
          type="button"
          className="button button-secondary"
          onClick={() => {
            setOpen(true);
          }}
        >
          {t.selfOpen}
        </button>
      </div>
    );
  }
  return (
    <div className="self-rating">
      <h3>{t.selfTitle}</h3>
      <p className="hint">{t.selfIntro}</p>
      {criteria.map((key) => (
        <fieldset key={key} className="choice">
          <legend>{labels?.[key] ?? t.criteria[key]}</legend>
          {SCORES.map((score) => (
            <label key={score}>
              <input
                type="radio"
                name={`${id}-${key}`}
                checked={scores[key] === score}
                onChange={() => {
                  onChange(key, score);
                }}
              />{" "}
              <span className="score-value">{t.scoreOption(score)}</span>{" "}
              <span className="score-name">{t.scoreNames[score]}</span>
            </label>
          ))}
        </fieldset>
      ))}
      <div className="actions foot">
        <button type="button" className="button" disabled={!complete} onClick={onSubmit}>
          {t.seeFeedback}
        </button>
      </div>
    </div>
  );
}

/** Criterion by criterion, also while the evaluation is still streaming. */
export function CriteriaList<Key extends CriterionLabel>({
  criteria,
  self,
  children,
  labels,
}: {
  labels?: Partial<Record<Key, string>> | undefined;
  /** Shown between the grades and their justifications, such as the model answers. */
  children?: ReactNode;
  /** A null score is one the app could not measure. */
  criteria: Partial<Record<Key, ShownCriterion | undefined>>;
  self?: Partial<Record<Key, number | undefined>> | undefined;
}) {
  const entries = (Object.entries(criteria) as [Key, ShownCriterion | undefined][]).flatMap(
    ([key, criterion]) =>
      criterion?.score === null || typeof criterion?.score === "number"
        ? [{ key, score: criterion.score, justification: criterion.justification }]
        : [],
  );
  const justified = entries.filter((entry) => entry.justification);
  return (
    <>
      <ol className="criteria">
        {entries.map(({ key, score }) => (
          <li key={key}>
            <span className="criterion-name">{labels?.[key] ?? t.criteria[key]}</span>
            <span className="dots" aria-hidden="true">
              {[1, 2, 3].map((n) => (
                <i key={n} data-on={score !== null && n <= score} />
              ))}
            </span>
            <span className="criterion-score">
              {score === null ? messages.flashDrill.unmeasured : t.score(score)}
            </span>
            {self?.[key] !== undefined && (
              <span className="criterion-self">{t.yourScore(self[key])}</span>
            )}
          </li>
        ))}
      </ol>
      {children}
      {justified.length > 0 && (
        <details>
          <summary>{t.why}</summary>
          <dl className="justifications">
            {justified.map(({ key, justification }) => (
              <div key={key}>
                <dt>{labels?.[key] ?? t.criteria[key]}</dt>
                <dd>{justification}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
    </>
  );
}

export interface ShownCriterion {
  score?: number | null | undefined;
  justification?: string | undefined;
}
