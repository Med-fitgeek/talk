// A stored attempt read again (F-56): the answer, then the rubric, the advice and the model
// answers, when it has been evaluated.
import {
  type Attempt,
  JouteTurnEvaluation,
  ProductionEvaluation,
  ProductionSelfEvaluation,
  RepartieEvaluation,
  RepartieSelfEvaluation,
  StructurationEvaluation,
  StructurationSelfEvaluation,
} from "@talk/shared";

import { messages } from "../../i18n/index.ts";
import { CriteriaList } from "./criteria.tsx";
import { DisputeButton } from "./DisputeButton.tsx";

const t = messages.attempt;
const tf = messages.feedback;

export function AttemptDetail({
  attempt,
  onDispute,
}: {
  attempt: Attempt;
  /** Offers to mark the evaluation "unfair" (F-62). */
  onDispute?: (disputed: boolean) => void;
}) {
  const drill = RepartieEvaluation.safeParse(attempt.evaluation).data;
  const talk = StructurationEvaluation.safeParse(attempt.evaluation).data;
  const production = ProductionEvaluation.safeParse(attempt.evaluation).data;
  const turn = JouteTurnEvaluation.safeParse(attempt.evaluation).data;
  const self = attempt.selfEvaluation;
  return (
    <>
      {attempt.joute && <p className="hint">{t.turn(attempt.joute.turn, attempt.joute.turns)}</p>}
      <p>
        <span className="label">{t.yourAnswer} : </span>
        {attempt.answerText === "" ? t.noAnswer : attempt.answerText}
      </p>
      {drill && (
        <CriteriaList
          criteria={drill.criteria}
          self={RepartieSelfEvaluation.safeParse(self).data?.scores}
        />
      )}
      {turn && <CriteriaList criteria={turn.criteria} />}
      {turn && (
        <>
          <h4>{tf.improvement}</h4>
          <p>{turn.tip}</p>
          {turn.betterVersion && (
            <>
              <h4>{messages.joute.betterVersion}</h4>
              <p>{turn.betterVersion.text}</p>
            </>
          )}
        </>
      )}
      {talk && (
        <CriteriaList
          criteria={{ ...talk.criteria, concision: talk.concision }}
          self={StructurationSelfEvaluation.safeParse(self).data?.scores}
        />
      )}
      {production && (
        <CriteriaList
          criteria={production.criteria}
          self={ProductionSelfEvaluation.safeParse(self).data?.scores}
        />
      )}
      {(drill ?? talk) && (
        <>
          <h4>{tf.improvement}</h4>
          <p>{(drill ?? talk)?.improvement}</p>
        </>
      )}
      {drill && (
        <>
          <h4>{tf.modelAnswers}</h4>
          <ul className="model-answers">
            {drill.modelAnswers.map((model) => (
              <li key={model.text}>
                <p>{model.text}</p>
              </li>
            ))}
          </ul>
        </>
      )}
      {talk && (
        <>
          <h4>{messages.speaking.restructured}</h4>
          <p>{talk.restructured}</p>
        </>
      )}
      {production && (
        <>
          {production.correction !== null && (
            <>
              <h4>{messages.production.correction}</h4>
              <p>{production.correction}</p>
            </>
          )}
          <h4>{messages.production.betterExample}</h4>
          <p>{production.betterExample}</p>
        </>
      )}
      {onDispute && attempt.evaluation !== null && (
        <DisputeButton initial={attempt.disputed} onChange={onDispute} />
      )}
    </>
  );
}
