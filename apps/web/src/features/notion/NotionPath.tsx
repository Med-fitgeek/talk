// A notion's path (ADR 0019, design.md "Leçon et parcours d'une notion"): the lesson, then
// recognizing, applying, creating and replying. Full screen, one idea at a time.
import {
  drillTimeLimitSeconds,
  isNotionStepOpen,
  isValidTechniqueProduction,
  NOTION_STEPS,
} from "@talk/engine";
import {
  type AnswerMode,
  type Attempt,
  type CorpusEntry,
  type FigureItemCard,
  type LessonLine,
  type LessonQuestion,
  ProductionEvaluation,
  productionItemCard,
  RepartieEvaluation,
  splitExample,
} from "@talk/shared";
import { type ReactNode, useEffect, useState } from "react";

import type { ApiClient } from "../../api/client.ts";
import { messages } from "../../i18n/index.ts";
import { useOnline } from "../../network/useOnline.ts";
import type { Store } from "../../storage/index.ts";
import { Icon } from "../exercise/Icon.tsx";
import { quotation, tie } from "../exercise/tie.ts";
import { useStartAtTop } from "../exercise/useStartAtTop.ts";
import { Feedback, type GradedDrill } from "../feedback/Feedback.tsx";
import { type DrillAnswer, FlashDrill } from "../flash-drill/FlashDrill.tsx";
import { ProductionFeedback } from "../production/ProductionFeedback.tsx";
import { type ProductionAnswer, ProductionField } from "../production/ProductionField.tsx";
import { techniqueCatalogue } from "../reviews/review-states.ts";
import { Exchange } from "./Exchange.tsx";
import { shownExamples, situationOf } from "./situations.ts";

const t = messages.notion;

type AnyLesson = Extract<CorpusEntry, { kind: "lesson" }>;
type Practice<K extends keyof AnyLesson> = { [P in K]: NonNullable<AnyLesson[P]> };
/** The corpus check guarantees the practice of each kind of lesson (content.ts). */
export type FigureLesson = AnyLesson & Practice<"applyTopics" | "freeTopics" | "replies">;
export type TechniqueLesson = AnyLesson & Practice<"applyLines" | "situations" | "challengeLines">;
export type FigureEntry = Extract<CorpusEntry, { kind: "figure" }>;
export type TechniqueEntry = Extract<CorpusEntry, { kind: "technique" }>;

/** What the path teaches, with its lesson. */
export type Notion =
  | { kind: "figure"; figure: FigureEntry; lesson: FigureLesson }
  | { kind: "technique"; technique: TechniqueEntry; lesson: TechniqueLesson };

export interface NotionPathProps {
  notion: Notion;
  corpus: readonly CorpusEntry[];
  /** The repartie level and unlocked techniques, for the model answers of the reply. */
  level: number;
  unlocked: ReadonlySet<string>;
  /** Steps already done: the path resumes at the next one. */
  done: number;
  /** Only the lesson's screens, to read it again. */
  lessonOnly?: boolean;
  acquired: boolean;
  answerMode: AnswerMode;
  onAnswerModeChange: (mode: AnswerMode) => void;
  client: Pick<ApiClient, "evaluate" | "transcribe">;
  store: Pick<Store, "addAttempt" | "updateAttempt" | "listAttempts">;
  onStepDone: (done: number) => void;
  /**
   * A correction that counts towards "acquis": the sentences of a figure's steps 3 and 4
   * (ADR 0019), the replies of a technique's steps 3 to 5 (ADR 0010, ADR 0022).
   */
  onProduction: (valid: boolean, at: Date) => void;
  onQuit: () => void;
  onFinished: () => void;
  random?: () => number;
}

export function NotionPath(props: NotionPathProps) {
  const { notion, onStepDone, onQuit, lessonOnly = false } = props;
  const { lesson } = notion;
  const name = notion.kind === "figure" ? notion.figure.name : notion.technique.name;
  const itemId = notion.kind === "figure" ? notion.figure.id : notion.technique.id;
  const [step, setStep] = useState(() => (lessonOnly ? 0 : props.done));
  /** Screen of the lesson, or question of the recognition. */
  const [screen, setScreen] = useState(0);
  const online = useOnline();
  useStartAtTop(`${String(step)}.${String(screen)}`);

  function complete() {
    const next = step + 1;
    if (!lessonOnly) onStepDone(next);
    setStep(next);
    setScreen(0);
  }

  function back() {
    if (step < 2 && screen > 0) setScreen(screen - 1);
    else onQuit();
  }

  let content: ReactNode;
  if (step === 0) {
    content = (
      <LessonScreens
        lesson={lesson}
        name={name}
        screen={screen}
        onNext={() => {
          if (screen < 2) setScreen(screen + 1);
          else if (lessonOnly) onQuit();
          else complete();
        }}
        lastLabel={lessonOnly ? t.close : t.continue}
      />
    );
  } else if (lessonOnly) {
    content = null;
  } else if (step === 1) {
    const question = lesson.recognize[screen];
    content = question && (
      <Question
        key={screen}
        tag={t.recognizeTag(screen + 1, lesson.recognize.length)}
        question={question}
        continueLabel={t.continue}
        onContinue={() => {
          if (screen < lesson.recognize.length - 1) setScreen(screen + 1);
          else complete();
        }}
      />
    );
  } else if (step >= NOTION_STEPS.length) {
    content = (
      <Done name={name} itemId={itemId} store={props.store} onFinished={props.onFinished} />
    );
  } else if (step === 4) {
    content = <Reply {...props} online={online} onDone={complete} />;
  } else if (notion.kind === "figure") {
    content = (
      <Sentence key={step} {...props} {...notion} step={step} online={online} onDone={complete} />
    );
  } else {
    content = (
      <Answer key={step} {...props} {...notion} step={step} online={online} onDone={complete} />
    );
  }

  return (
    <div className="exercise notion" data-halo={lesson.module}>
      <div className="exercise-head">
        <button type="button" className="quit" aria-label={t.back} onClick={back}>
          <Icon name="back" />
        </button>
        <span
          className="segments"
          role="img"
          aria-label={t.progress(Math.min(step + 1, NOTION_STEPS.length), NOTION_STEPS.length)}
        >
          {NOTION_STEPS.map((name, i) => (
            <i key={name} data-done={i < step} data-current={i === step} />
          ))}
        </span>
      </div>
      {content}
    </div>
  );
}

function Quote({ source }: { source: string }) {
  const { text, marked } = quotation(source);
  return (
    <blockquote className={`their-line ${marked ? "quoted" : "dialogue"}`}>{tie(text)}</blockquote>
  );
}

/** Three examples: dialogues for a technique, cards for a figure, whose others stay folded. */
function Examples({ lesson }: { lesson: AnyLesson }) {
  const shown = shownExamples(lesson.examples);
  if (lesson.target.startsWith("technique.")) {
    return (
      <ul className="examples exchanges">
        {shown.map((example) => {
          const exchange = splitExample(example.text);
          return (
            <li key={example.text}>
              <span className="tag">{example.situation}</span>
              {exchange ? <Exchange {...exchange} you /> : <p>{tie(example.text)}</p>}
            </li>
          );
        })}
      </ul>
    );
  }
  const others = lesson.examples.filter((example) => !shown.includes(example));
  return (
    <>
      <FigureExamples examples={shown} />
      {others.length > 0 && (
        <details>
          <summary>{t.otherExamples}</summary>
          <FigureExamples examples={others} />
        </details>
      )}
    </>
  );
}

function FigureExamples({ examples }: { examples: AnyLesson["examples"] }) {
  return (
    <ul className="examples">
      {examples.map((example) => {
        const { hue, icon } = situationOf(example.situation);
        return (
          <li key={example.text} data-hue={hue}>
            <span className="situation">
              <Icon name={icon} />
              {example.situation}
            </span>
            <p>{tie(example.text)}</p>
          </li>
        );
      })}
    </ul>
  );
}

function LessonScreens({
  lesson,
  name,
  screen,
  onNext,
  lastLabel,
}: {
  lesson: AnyLesson;
  name: string;
  screen: number;
  onNext: () => void;
  lastLabel: string;
}) {
  if (screen === 2) {
    return (
      <Question
        tag={t.trapTag}
        question={lesson.trap}
        continueLabel={lastLabel}
        onContinue={onNext}
      />
    );
  }
  const { illustration } = lesson;
  return (
    <section className="card" key={screen}>
      {screen === 0 ? (
        <>
          <p className="tag">{t.ideaTag}</p>
          <h1>{name}</h1>
          <p className="idea">{tie(lesson.idea)}</p>
          {illustration && (
            <figure className="illustration">
              <p className="from">{tie(illustration.from)}</p>
              <span className="becomes" aria-hidden="true">
                ↓
              </span>
              <p className="to">{tie(illustration.to)}</p>
              <blockquote className="their-line quoted">{tie(illustration.sentence)}</blockquote>
            </figure>
          )}
        </>
      ) : (
        <>
          <p className="tag">{t.examplesTag}</p>
          <h1>{name}</h1>
          <Examples lesson={lesson} />
        </>
      )}
      <div className="foot">
        <button type="button" className="button" onClick={onNext}>
          {t.continue}
        </button>
      </div>
    </section>
  );
}

/** One question answered with a tap: a wrong option stays there to be tried again. */
function Question({
  tag,
  question,
  continueLabel,
  onContinue,
}: {
  tag: string;
  question: LessonQuestion;
  continueLabel: string;
  onContinue: () => void;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  /** Counts the wrong taps, so that the same one shakes again. */
  const [misses, setMisses] = useState(0);
  const right = picked === question.answer;
  return (
    <section className="card">
      <p className="tag">{tag}</p>
      <h1>{tie(question.question)}</h1>
      {question.quote !== undefined && <Quote source={question.quote} />}
      <ul className="options">
        {question.options.map((option, index) => {
          const state = index !== picked ? undefined : right ? "right" : "wrong";
          return (
            <li key={`${String(index)}.${String(state === "wrong" ? misses : 0)}`}>
              <button
                type="button"
                data-state={state}
                disabled={right && index !== picked}
                onClick={() => {
                  if (right) return;
                  setPicked(index);
                  if (index !== question.answer) setMisses(misses + 1);
                }}
              >
                <span>{tie(option)}</span>
                {state && <Icon name={state === "right" ? "check" : "close"} />}
              </button>
            </li>
          );
        })}
      </ul>
      <div role="status" className="verdict">
        {picked !== null && (
          <p>
            <strong>{right ? t.right : t.wrong}</strong> {right && tie(question.explanation)}
          </p>
        )}
      </div>
      <div className="foot">
        <button type="button" className="button" disabled={!right} onClick={onContinue}>
          {continueLabel}
        </button>
      </div>
    </section>
  );
}

function Offline({ onQuit }: { onQuit: () => void }) {
  return (
    <section className="card">
      <h1>{t.offlineTitle}</h1>
      <p role="status">{t.offline}</p>
      <div className="foot">
        <button type="button" className="button" onClick={onQuit}>
          {t.quit}
        </button>
      </div>
    </section>
  );
}

/** Steps 3 and 4: one sentence, on a topic given or chosen, corrected by the evaluator. */
function Sentence({
  lesson,
  figure,
  step,
  online,
  acquired,
  client,
  store,
  onProduction,
  onQuit,
  onDone,
  random = Math.random,
  answerMode,
  onAnswerModeChange,
}: NotionPathProps & {
  lesson: FigureLesson;
  figure: FigureEntry;
  step: number;
  online: boolean;
  onDone: () => void;
}) {
  const given = step === 2;
  const [topic, setTopic] = useState<string | null>(() =>
    given ? pick(lesson.applyTopics, random) : null,
  );
  const [answer, setAnswer] = useState<ProductionAnswer | null>(null);
  const [round, setRound] = useState(0);
  if (!answer && !isNotionStepOpen(step, online)) return <Offline onQuit={onQuit} />;
  return (
    <section className="card">
      <p className="tag">{given ? t.applyTag : t.createTag}</p>
      <h1>{tie(t.imposed(figure.name))}</h1>
      {!given && !answer && (
        <fieldset className="choice topics">
          <legend>{t.chooseTopic}</legend>
          {lesson.freeTopics.map((option) => (
            <label key={option}>
              <input
                type="radio"
                name="topic"
                checked={topic === option}
                onChange={() => {
                  setTopic(option);
                }}
              />{" "}
              {option}
            </label>
          ))}
        </fieldset>
      )}
      {topic !== null && (given || answer) && (
        <p className="topic">
          <span className="label">{t.topic} : </span>
          {topic}
        </p>
      )}
      {topic === null ? null : answer ? (
        <ProductionFeedback
          key={round}
          item={figure}
          register="courant"
          topic={topic}
          answer={answer}
          acquired={acquired}
          client={client}
          store={store}
          onEvaluated={onProduction}
          onNext={onDone}
          nextLabel={t.continue}
          gate={{
            retryLabel: t.retry,
            onRetry: () => {
              setRound(round + 1);
            },
          }}
        />
      ) : (
        <ProductionField
          client={client}
          onSubmit={setAnswer}
          answerMode={answerMode}
          onAnswerModeChange={onAnswerModeChange}
        />
      )}
    </section>
  );
}

/**
 * A technique's steps 3 and 4 (ADR 0022): a reply to a line, given or picked by its situation,
 * with no chrono.
 */
function Answer({
  lesson,
  technique,
  step,
  online,
  corpus,
  level,
  unlocked,
  client,
  store,
  onProduction,
  onQuit,
  onDone,
  random = Math.random,
  answerMode,
  onAnswerModeChange,
}: NotionPathProps & {
  lesson: TechniqueLesson;
  technique: TechniqueEntry;
  step: number;
  online: boolean;
  onDone: () => void;
}) {
  const given = step === 2;
  const [line, setLine] = useState<LessonLine | null>(() =>
    given ? pickLine(lesson.applyLines, random) : null,
  );
  const [answer, setAnswer] = useState<DrillAnswer | null>(null);
  const [round, setRound] = useState(0);
  if (!answer && !isNotionStepOpen(step, online)) return <Offline onQuit={onQuit} />;
  if (line && answer) {
    const drill = techniqueDrill(lesson, technique, line, null, corpus, level, unlocked);
    return (
      <Feedback
        key={round}
        drill={drill}
        answer={answer}
        client={client}
        store={store}
        onEvaluated={(evaluation, at) => {
          onProduction(isValid(evaluation), at);
        }}
        onNext={onDone}
        nextLabel={t.continue}
        gate={{
          retryLabel: t.retry,
          onRetry: () => {
            setAnswer(null);
            setRound(round + 1);
          },
        }}
      />
    );
  }
  return (
    <section className="card">
      <p className="tag">{given ? t.answerTag : t.situationTag}</p>
      <h1>{tie(t.answerWith(technique.name))}</h1>
      {!given && (
        <fieldset className="choice topics">
          <legend>{t.chooseSituation}</legend>
          {lesson.situations.map((option) => (
            <label key={option.line}>
              <input
                type="radio"
                name="situation"
                checked={line === option}
                onChange={() => {
                  setLine(option);
                }}
              />{" "}
              {option.situation}
            </label>
          ))}
        </fieldset>
      )}
      {line && (
        <>
          <p className="topic">{line.speaker}</p>
          <blockquote className="their-line quoted">{tie(line.line)}</blockquote>
          <ProductionField
            key={line.line}
            label={messages.flashDrill.answerLabel}
            client={client}
            onSubmit={({ wordsPerMinute, ...said }) => {
              setAnswer({ ...said, metrics: { latencyMs: null, wordsPerMinute } });
            }}
            answerMode={answerMode}
            onAnswerModeChange={onAnswerModeChange}
          />
        </>
      )}
    </section>
  );
}

/** Step 5: a line to answer against the clock, under the drill's rules. */
function Reply({
  notion,
  corpus,
  level,
  unlocked,
  online,
  answerMode,
  onAnswerModeChange,
  client,
  store,
  onProduction,
  onQuit,
  onDone,
  random = Math.random,
}: NotionPathProps & { online: boolean; onDone: () => void }) {
  const draw = () =>
    notion.kind === "figure"
      ? replyDrill(notion.lesson, notion.figure, corpus, level, unlocked, random)
      : challengeDrill(notion.lesson, notion.technique, corpus, level, unlocked, random);
  const [round, setRound] = useState(0);
  const [drill, setDrill] = useState(draw);
  const [answer, setAnswer] = useState<DrillAnswer | null>(null);
  const restart = () => {
    setAnswer(null);
    setRound(round + 1);
    setDrill(draw());
  };
  if (!answer && !isNotionStepOpen(4, online)) return <Offline onQuit={onQuit} />;
  return answer ? (
    <Feedback
      key={round}
      drill={drill}
      answer={answer}
      client={client}
      store={store}
      {...(notion.kind === "technique"
        ? {
            onEvaluated: (evaluation: RepartieEvaluation, at: Date) => {
              onProduction(isValid(evaluation), at);
            },
          }
        : {})}
      onNext={onDone}
      nextLabel={t.continue}
      gate={{ retryLabel: t.retry, onRetry: restart }}
    />
  ) : (
    <FlashDrill
      key={round}
      title={t.replyTitle}
      drill={drill}
      answerMode={answerMode}
      onAnswerModeChange={onAnswerModeChange}
      onAnswered={setAnswer}
      onSkip={restart}
      skipLabel={t.retry}
      client={client}
    />
  );
}

/** A figure's reply reads "Speaker : « line »". */
export function replyDrill(
  lesson: FigureLesson,
  figure: FigureEntry,
  corpus: readonly CorpusEntry[],
  level: number,
  unlocked: ReadonlySet<string>,
  random: () => number,
) {
  const reply = pick(lesson.replies, random);
  const [, speaker, line] = /^(.+?)\s*:\s*«\s*(.+?)\s*»$/.exec(reply) ?? [];
  return {
    scenario: {
      id: lesson.id,
      context: speaker === undefined ? figure.name : t.speaker(speaker),
      theirLine: line ?? reply,
      register: "informel" as const,
    },
    timeLimitSeconds: drillTimeLimitSeconds(level),
    techniques: techniqueCatalogue(corpus, level, unlocked),
    imposedTechniqueId: null,
    imposedFramework: null,
    imposedFigure: productionItemCard(figure) as FigureItemCard,
  };
}

function challengeDrill(
  lesson: TechniqueLesson,
  technique: TechniqueEntry,
  corpus: readonly CorpusEntry[],
  level: number,
  unlocked: ReadonlySet<string>,
  random: () => number,
) {
  const line = pickLine(lesson.challengeLines, random);
  const limit = drillTimeLimitSeconds(level);
  return {
    ...techniqueDrill(lesson, technique, line, limit, corpus, level, unlocked),
    timeLimitSeconds: limit,
  };
}

/** A line of the lesson, answered with its technique. */
function techniqueDrill(
  lesson: TechniqueLesson,
  technique: TechniqueEntry,
  line: LessonLine,
  timeLimitSeconds: number | null,
  corpus: readonly CorpusEntry[],
  level: number,
  unlocked: ReadonlySet<string>,
): GradedDrill {
  const known = techniqueCatalogue(corpus, level, unlocked);
  return {
    scenario: {
      id: lesson.id,
      context: line.speaker,
      theirLine: line.line,
      register: line.register,
    },
    timeLimitSeconds,
    techniques: known.some((card) => card.id === technique.id) ? known : [...known, technique],
    imposedTechniqueId: technique.id,
    imposedFramework: null,
  };
}

function isValid({ criteria }: RepartieEvaluation): boolean {
  return isValidTechniqueProduction({
    pertinence: criteria.pertinence.score,
    ...(criteria.technique ? { technique: criteria.technique.score } : {}),
  });
}

function Done({
  name,
  itemId,
  store,
  onFinished,
}: {
  name: string;
  itemId: string;
  store: Pick<Store, "listAttempts">;
  onFinished: () => void;
}) {
  const [best, setBest] = useState<string | null>(null);
  useEffect(() => {
    void store.listAttempts().then(
      (attempts) => {
        setBest(bestSentence(attempts, itemId));
      },
      (error: unknown) => {
        console.error("Could not read the attempts", error);
      },
    );
  }, [store, itemId]);
  return (
    <section className="card done">
      <h1>{t.doneTitle}</h1>
      <p>{tie(t.scheduled(name))}</p>
      {best !== null && (
        <>
          <p className="label">{t.best}</p>
          <blockquote className="their-line quoted">{tie(best)}</blockquote>
        </>
      )}
      <p>{t.tryToday}</p>
      <div className="foot">
        <button type="button" className="button" onClick={onFinished}>
          {t.finish}
        </button>
      </div>
    </section>
  );
}

/** The corrected sentence or reply with the highest grades; the latest on a tie. */
export function bestSentence(attempts: readonly Attempt[], itemId: string): string | null {
  let best: { text: string; total: number; at: Date } | null = null;
  for (const attempt of attempts) {
    const total = totalOf(attempt, itemId);
    if (total === null) continue;
    const at = attempt.createdAt;
    if (!best || total > best.total || (total === best.total && at > best.at)) {
      best = { text: attempt.answerText, total, at };
    }
  }
  return best?.text ?? null;
}

/** The sum of the grades of a correction that used the notion; null for any other attempt. */
function totalOf({ exerciseType, itemIds, evaluation }: Attempt, itemId: string): number | null {
  const [first, second] = itemIds;
  let scores: ({ score: number } | undefined)[];
  if (exerciseType === "production" && first === itemId) {
    const graded = ProductionEvaluation.safeParse(evaluation).data;
    if (!graded) return null;
    scores = Object.values(graded.criteria);
  } else if (
    exerciseType === "flash-drill" &&
    second === itemId &&
    itemId.startsWith("technique.")
  ) {
    const graded = RepartieEvaluation.safeParse(evaluation).data;
    if (!graded) return null;
    scores = Object.values(graded.criteria);
  } else {
    return null;
  }
  return scores.reduce((sum, criterion) => sum + (criterion?.score ?? 0), 0);
}

function pickLine(lines: readonly LessonLine[], random: () => number): LessonLine {
  // The corpus check guarantees at least two lines.
  const line = lines[Math.floor(random() * lines.length)];
  if (!line) throw new Error("A lesson has no line to answer");
  return line;
}

function pick(list: readonly string[], random: () => number): string {
  return list[Math.floor(random() * list.length)] ?? "";
}
