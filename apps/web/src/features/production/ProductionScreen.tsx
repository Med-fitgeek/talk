// T2.4b, F-41: free production of a word or a figure ("Production libre" in
// specs/docs/modules/03-vocabulaire.md). No timer; typed or dictated.
import {
  type ProductionItem,
  type ReviewItem,
  type ReviewState,
  nameCardType,
  pickProduction,
  productionRegisters,
} from "@talk/engine";
import type { AnswerMode, ProductionRegister } from "@talk/shared";
import { useState } from "react";

import { type ApiClient, api } from "../../api/client.ts";
import { messages } from "../../i18n/index.ts";
import type { Store } from "../../storage/index.ts";
import { StateView } from "../exercise/StateView.tsx";
import { productionObjective } from "./exercise.ts";
import { type ProductionAnswer, ProductionField } from "./ProductionField.tsx";
import { ProductionFeedback } from "./ProductionFeedback.tsx";

const t = messages.production;
/** Items kept out of the next picks, so that a failed one does not come back at once. */
const RECENT_LIMIT = 5;

export interface ProductionScreenProps {
  /** Items the learner's levels give access to. */
  items: readonly ReviewItem[];
  states: readonly ReviewState[];
  store: Pick<Store, "addAttempt" | "updateAttempt">;
  /** An item was produced, validly or not; recorded on its name card. */
  onProduction: (itemId: string, cardType: string, valid: boolean, at: Date) => void;
  client?: Pick<ApiClient, "transcribe" | "evaluate">;
  /** Items just produced, kept out of the next pick. */
  initialRecent?: readonly string[];
  /** Takes over after the feedback: the daily session decides what comes next. */
  onNext?: () => void;
  nextLabel?: string;
  random?: () => number;
  now?: () => Date;
  answerMode?: AnswerMode | undefined;
  onAnswerModeChange?: ((mode: AnswerMode) => void) | undefined;
}

interface Exercise {
  item: ProductionItem;
  register: ProductionRegister;
}

export function ProductionScreen({
  items,
  states,
  store,
  onProduction,
  client = api,
  initialRecent = [],
  onNext,
  nextLabel,
  random = Math.random,
  now = () => new Date(),
  answerMode,
  onAnswerModeChange,
}: ProductionScreenProps) {
  const [recent, setRecent] = useState<string[]>(() => [...initialRecent]);
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [answer, setAnswer] = useState<ProductionAnswer | null>(null);
  const [round, setRound] = useState(0);
  // Follows the reviews as they happen, until the exercise starts.
  const pick = pickProduction({ items, states, now: now(), exclude: recent });

  function start() {
    if (!pick) return;
    const registers = productionRegisters(pick.item);
    const register = registers[Math.floor(random() * registers.length)] ?? "courant";
    setExercise({ item: pick.item, register });
    setAnswer(null);
    setRound((n) => n + 1);
  }

  function finish(done: ProductionItem) {
    if (onNext) {
      onNext();
      return;
    }
    setRecent((current) => [done.id, ...current].slice(0, RECENT_LIMIT));
    setExercise(null);
    setAnswer(null);
  }

  const acquired =
    exercise !== null &&
    states.some(
      (s) =>
        s.itemId === exercise.item.id &&
        s.cardType === nameCardType(exercise.item.kind) &&
        s.status === "acquired",
    );

  return (
    <section className="card" aria-labelledby="production-title">
      <h1 id="production-title">{t.title}</h1>
      {exercise === null ? (
        pick ? (
          <>
            <p>{t.intro}</p>
            <div className="foot">
              <button type="button" className="button" onClick={start}>
                {t.start}
              </button>
            </div>
          </>
        ) : (
          <StateView icon="empty" message={t.nothing} />
        )
      ) : (
        <>
          <p>{productionObjective(exercise.item, exercise.register)}</p>
          {answer === null ? (
            <ProductionField
              key={round}
              client={client}
              onSubmit={setAnswer}
              answerMode={answerMode}
              onAnswerModeChange={onAnswerModeChange}
            />
          ) : (
            <ProductionFeedback
              key={round}
              item={exercise.item}
              register={exercise.register}
              answer={answer}
              acquired={acquired}
              client={client}
              store={store}
              onEvaluated={(valid, at) => {
                onProduction(exercise.item.id, nameCardType(exercise.item.kind), valid, at);
              }}
              onNext={() => {
                finish(exercise.item);
              }}
              nextLabel={nextLabel}
            />
          )}
        </>
      )}
    </section>
  );
}
