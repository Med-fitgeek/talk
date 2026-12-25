import { type CorpusEntry, splitExample } from "@talk/shared";
import type { ReactNode } from "react";

import { messages } from "../../i18n/index.ts";
import { quotation, tie } from "../exercise/tie.ts";
import { Exchange } from "../notion/Exchange.tsx";
import { Notes } from "./Notes.tsx";
import { Section } from "./Section.tsx";

const t = messages.catalogue;

export type Technique = Extract<CorpusEntry, { kind: "technique" }>;

export type TechniqueLesson = Extract<CorpusEntry, { kind: "lesson" }>;

/** The lesson's exchanges, with their situation: every one of them, unlike its screen. */
function LessonExchanges({ lesson }: { lesson: TechniqueLesson }) {
  return (
    <ul className="examples exchanges">
      {lesson.examples.map((example) => {
        const exchange = splitExample(example.text);
        return (
          <li key={example.text}>
            <span className="tag">{example.situation}</span>
            {exchange && <Exchange {...exchange} you />}
          </li>
        );
      })}
    </ul>
  );
}

function CardExamples({ technique }: { technique: Technique }) {
  return (
    <ul className="examples">
      {technique.examples.map((example) => (
        <li key={example.theirLine}>
          <span className="tag">{messages.flashDrill.register[example.register]}</span>
          <p>
            <span className="label">{t.theySay} : </span>« {example.theirLine} »
          </p>
          <p>
            <span className="label">{t.answer} : </span>« {example.answer} »
          </p>
          <p className="hint">{example.comment}</p>
        </li>
      ))}
    </ul>
  );
}

function Lines({ lines }: { lines: readonly string[] }) {
  return (
    <ul>
      {lines.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  );
}

/**
 * A technique before its discovery: the lesson's idea and illustration, then the two parts of the
 * sheet one tap away. The discovery button goes between them.
 */
export function TechniqueIntro({
  technique,
  lesson,
  children,
}: {
  technique: Technique;
  lesson: TechniqueLesson;
  children: ReactNode;
}) {
  const { illustration } = lesson;
  return (
    <>
      <p className="idea">{tie(lesson.idea)}</p>
      {illustration && (
        <div className="intro-exchange">
          <Exchange line={quotation(illustration.from).text} reply={illustration.sentence} />
        </div>
      )}
      {children}
      <div className="intro-links">
        <details className="section">
          <summary>{t.whenToUseOrAvoid}</summary>
          <h3>{t.whenToUse}</h3>
          <Lines lines={technique.whenToUse} />
          <h3>{t.whenToAvoid}</h3>
          <Lines lines={technique.whenToAvoid} />
          <Notes title={t.notes} body={technique.body} />
        </details>
        <details className="section">
          <summary>{t.allExamples}</summary>
          <LessonExchanges lesson={lesson} />
          <CardExamples technique={technique} />
        </details>
      </div>
    </>
  );
}

/** F-22: what a technique is for, when to avoid it, and its annotated examples. */
export function TechniqueSheet({
  technique,
  lesson,
  folded = false,
}: {
  technique: Technique;
  /** Its examples join the sheet's. */
  lesson?: TechniqueLesson | undefined;
  folded?: boolean;
}) {
  return (
    <>
      <p>
        <span className="label">{t.principle} : </span>
        {technique.principle}
      </p>
      <Section title={t.whenToUse} folded={folded}>
        <Lines lines={technique.whenToUse} />
      </Section>
      <Section title={t.whenToAvoid} folded={folded}>
        <Lines lines={technique.whenToAvoid} />
      </Section>
      <Section title={t.examples} folded={folded}>
        {lesson && <LessonExchanges lesson={lesson} />}
        <CardExamples technique={technique} />
      </Section>
      <Notes title={t.notes} body={technique.body} folded={folded} />
    </>
  );
}
