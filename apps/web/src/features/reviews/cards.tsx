// The review cards, all graded on the device. Each answers before it is corrected (pedagogy.md).
import {
  DEFINITION_TO_WORD,
  EXAMPLE_TO_FIGURE,
  PRECISE_WORD,
  type ReviewGrade,
  type ReviewItem,
  figureCard,
  gradeTechniqueChoice,
  gradeTypedSteps,
  gradeTypedWord,
  techniqueCard,
} from "@talk/engine";
import { type ReactNode, useState } from "react";

import { messages } from "../../i18n/index.ts";
import { Icon } from "../exercise/Icon.tsx";

const t = messages.reviews;
type Framework = Extract<ReviewItem, { kind: "framework" }>;
type Technique = Extract<ReviewItem, { kind: "technique" }>;
type Word = Extract<ReviewItem, { kind: "word" }>;
type Figure = Extract<ReviewItem, { kind: "figure" }>;

interface CardProps {
  /** Records the review; called once per card. */
  onGrade: (grade: ReviewGrade) => void;
  onNext: () => void;
}

function Next({ onNext }: { onNext: () => void }) {
  return (
    <div className="foot">
      <button type="button" className="button" onClick={onNext}>
        {t.next}
      </button>
    </div>
  );
}

function ChoiceCard({
  question,
  choices,
  rightId,
  nameOf,
  explanation,
  onChoose,
  onNext,
}: {
  question: string;
  choices: readonly string[];
  rightId: string;
  nameOf: (id: string) => string;
  explanation: string;
  onChoose: (id: string) => void;
  onNext: () => void;
}) {
  const [chosen, setChosen] = useState<string | null>(null);
  return (
    <>
      <fieldset className="review-choices">
        <legend>{question}</legend>
        {choices.map((id) => (
          <button
            key={id}
            type="button"
            className={
              chosen !== null && id === rightId
                ? "button button-right"
                : id === chosen
                  ? "button button-wrong"
                  : "button button-secondary"
            }
            aria-pressed={chosen === id}
            disabled={chosen !== null}
            onClick={() => {
              setChosen(id);
              onChoose(id);
            }}
          >
            {/* Right and wrong are told apart by their mark, not by colour alone. */}
            {chosen !== null && (id === rightId || id === chosen) && (
              <Icon name={id === rightId ? "check" : "close"} />
            )}
            {nameOf(id)}
          </button>
        ))}
      </fieldset>
      {chosen !== null && (
        <>
          <p role="status">
            {chosen === rightId ? t.right : t.wrong(nameOf(rightId))} {explanation}
          </p>
          <Next onNext={onNext} />
        </>
      )}
    </>
  );
}

function TechniqueChoiceCard({
  technique,
  catalogue,
  random,
  onGrade,
  onNext,
}: CardProps & {
  technique: Technique;
  catalogue: readonly Technique[];
  random: () => number;
}) {
  const [card] = useState(() => techniqueCard({ technique, catalogue, random }));
  return (
    <>
      <p>
        <span className="label">{t.theySay} : </span>
      </p>
      <blockquote className="their-line quoted">{card.example.theirLine}</blockquote>
      <p>
        <span className="label">{t.answered} : </span>
        {card.example.answer}
      </p>
      <ChoiceCard
        question={t.question}
        choices={card.choices}
        rightId={card.techniqueId}
        nameOf={(id) => catalogue.find((c) => c.id === id)?.name ?? id}
        explanation={technique.principle}
        onChoose={(id) => {
          onGrade(gradeTechniqueChoice(card, id));
        }}
        onNext={onNext}
      />
    </>
  );
}

function FigureChoiceCard({
  figure,
  catalogue,
  random,
  onGrade,
  onNext,
}: CardProps & { figure: Figure; catalogue: readonly Figure[]; random: () => number }) {
  const [card] = useState(() => figureCard({ figure, catalogue, random }));
  return (
    <>
      <blockquote className="their-line">{card.example}</blockquote>
      <ChoiceCard
        question={t.figureQuestion}
        choices={card.choices}
        rightId={card.figureId}
        nameOf={(id) => catalogue.find((c) => c.id === id)?.name ?? id}
        explanation={figure.definition}
        onChoose={(id) => {
          onGrade(id === card.figureId ? "good" : "again");
        }}
        onNext={onNext}
      />
    </>
  );
}

/** The word asked from a prompt (its definition, or a vague sentence), graded on the device. */
function TypedWordCard({
  word,
  prompt,
  onGrade,
  onNext,
}: CardProps & { word: Word; prompt: ReactNode }) {
  const [answer, setAnswer] = useState("");
  const [grade, setGrade] = useState<ReviewGrade | null>(null);
  return (
    <>
      {prompt}
      {/* Narrows the synonyms down (specs/docs/modules/03-vocabulaire.md). */}
      <p className="hint">{t.wordHint(word.partOfSpeech, word.form.normalize("NFC").charAt(0))}</p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (grade !== null) return;
          const result = gradeTypedWord(word.form, answer);
          setGrade(result);
          onGrade(result);
        }}
      >
        <label className="field">
          {t.yourWord}
          {/* No help from the phone keyboard: the word is what is being recalled. */}
          <input
            type="text"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            value={answer}
            readOnly={grade !== null}
            onChange={(event) => {
              setAnswer(event.target.value);
            }}
          />
        </label>
        {grade === null && (
          <div className="actions foot">
            <button type="submit" className="button">
              {t.submit}
            </button>
          </div>
        )}
      </form>
      {grade !== null && (
        <>
          <p role="status">{grade === "again" ? t.wrong(word.form) : t.right}</p>
          <Next onNext={onNext} />
        </>
      )}
    </>
  );
}

/** The steps of a framework, typed in order before they are shown. */
function TypedStepsCard({ framework, onGrade, onNext }: CardProps & { framework: Framework }) {
  const [answers, setAnswers] = useState(() => framework.steps.map(() => ""));
  const [grade, setGrade] = useState<ReviewGrade | null>(null);
  return (
    <>
      <p className="their-line">{t.stepsQuestion(framework.name)}</p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (grade !== null) return;
          const result = gradeTypedSteps(framework, answers);
          setGrade(result);
          onGrade(result);
        }}
      >
        {answers.map((answer, i) => (
          <label key={i} className="field">
            {t.step(i + 1)}
            <input
              type="text"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={answer}
              readOnly={grade !== null}
              onChange={(event) => {
                const { value } = event.target;
                setAnswers((current) => current.map((a, j) => (j === i ? value : a)));
              }}
            />
          </label>
        ))}
        {grade === null && (
          <div className="actions foot">
            <button type="submit" className="button">
              {t.submit}
            </button>
          </div>
        )}
      </form>
      {grade !== null && (
        <>
          <p role="status">
            {grade === "again" ? t.wrongSteps(framework.steps.map((s) => s.label)) : t.right}
          </p>
          <Next onNext={onNext} />
        </>
      )}
    </>
  );
}

/** A free answer, then the definition, then the learner's own verdict. */
function SelfRatedCard({
  name,
  instruction,
  correction,
  onGrade,
  onNext,
}: CardProps & { name: string; instruction: string; correction: ReactNode }) {
  const [answer, setAnswer] = useState("");
  const [shown, setShown] = useState(false);
  function rate(grade: ReviewGrade) {
    onGrade(grade);
    onNext();
  }
  return (
    <>
      <h3>{name}</h3>
      <p>{instruction}</p>
      <label className="field">
        {t.yourExplanation}
        <textarea
          rows={3}
          aria-describedby="answer-hint"
          value={answer}
          readOnly={shown}
          onChange={(event) => {
            setAnswer(event.target.value);
          }}
        />
      </label>
      <p id="answer-hint" className="field-hint">
        {t.staysHere}
      </p>
      {shown ? (
        <>
          {correction}
          <p>{t.selfQuestion}</p>
          <div className="actions foot verdicts">
            <button
              type="button"
              className="button"
              onClick={() => {
                rate("good");
              }}
            >
              <Icon name="check" />
              {t.succeeded}
            </button>
            <button
              type="button"
              className="button button-secondary"
              onClick={() => {
                rate("again");
              }}
            >
              <Icon name="close" />
              {t.failedCard}
            </button>
          </div>
        </>
      ) : (
        <div className="actions foot">
          <button
            type="button"
            className="button"
            disabled={answer.trim() === ""}
            onClick={() => {
              setShown(true);
            }}
          >
            {t.reveal}
          </button>
        </div>
      )}
    </>
  );
}

export function ReviewCard({
  item,
  cardType,
  items,
  random,
  ...props
}: CardProps & {
  item: ReviewItem;
  cardType: string;
  /** Everything unlocked, where the choices of a card come from. */
  items: readonly ReviewItem[];
  random: () => number;
}) {
  switch (item.kind) {
    case "framework":
      return <TypedStepsCard {...props} framework={item} />;
    case "technique":
      return (
        <TechniqueChoiceCard
          {...props}
          technique={item}
          catalogue={items.filter((i): i is Technique => i.kind === "technique")}
          random={random}
        />
      );
    case "word":
      if (cardType === DEFINITION_TO_WORD) {
        const prompt = <p className="their-line">{item.definition}</p>;
        return <TypedWordCard {...props} word={item} prompt={prompt} />;
      }
      if (cardType === PRECISE_WORD) {
        const prompt = (
          <>
            <p>{t.preciseWord}</p>
            <blockquote className="their-line">{item.vagueSentence}</blockquote>
          </>
        );
        return <TypedWordCard {...props} word={item} prompt={prompt} />;
      }
      return (
        <SelfRatedCard
          {...props}
          name={item.form}
          instruction={t.explainWord}
          correction={<p className="notice">{item.definition}</p>}
        />
      );
    case "figure":
      return cardType === EXAMPLE_TO_FIGURE ? (
        <FigureChoiceCard
          {...props}
          figure={item}
          catalogue={items.filter((i): i is Figure => i.kind === "figure")}
          random={random}
        />
      ) : (
        <SelfRatedCard
          {...props}
          name={item.name}
          instruction={t.explainFigure}
          correction={
            <div className="notice">
              <p>{item.definition}</p>
              <p>
                <span className="label">{t.effect} : </span>
                {item.effect}
              </p>
            </div>
          }
        />
      );
  }
}
