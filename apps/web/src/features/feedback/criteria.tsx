// The rubric as the learner sees it, shared by the exercises graded by Claude (F-60, F-61).
import type { Criterion } from "@talk/shared";
import { useId } from "react";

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
}: {
  criteria: readonly Key[];
  scores: Partial<Record<Key, number>>;
  onChange: (key: Key, score: number) => void;
  onSubmit: () => void;
  onSkip: () => void;
}) {
  // Two exercises can be on screen: their radio groups must not be shared.
  const id = useId();
  const complete = criteria.every((key) => scores[key] !== undefined);
  return (
    <div className="self-rating">
      <h3>{t.selfTitle}</h3>
      <p className="hint">{t.selfIntro}</p>
      {criteria.map((key) => (
        <fieldset key={key} className="choice">
          <legend>{t.criteria[key]}</legend>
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
              {t.scoreOption(score)}
            </label>
          ))}
        </fieldset>
      ))}
      <div className="actions">
        <button type="button" className="button" disabled={!complete} onClick={onSubmit}>
          {t.selfSubmit}
        </button>
        <button type="button" className="button button-secondary" onClick={onSkip}>
          {t.selfSkip}
        </button>
      </div>
    </div>
  );
}

/** Criterion by criterion, also while the evaluation is still streaming. */
export function CriteriaList<Key extends CriterionLabel>({
  criteria,
  self,
}: {
  criteria: Partial<Record<Key, Partial<Criterion> | undefined>>;
  self?: Partial<Record<Key, number | undefined>> | undefined;
}) {
  const entries = Object.entries(criteria) as [Key, Partial<Criterion> | undefined][];
  return (
    <ol className="criteria">
      {entries.map(([key, criterion]) =>
        typeof criterion?.score === "number" ? (
          <li key={key}>
            <span className="criterion-name">{t.criteria[key]}</span>
            <span className="criterion-score">{t.score(criterion.score)}</span>
            {self?.[key] !== undefined && (
              <span className="criterion-self">{t.yourScore(self[key])}</span>
            )}
            {criterion.justification && <p className="criterion-why">{criterion.justification}</p>}
          </li>
        ) : null,
      )}
    </ol>
  );
}
