import type { CorpusEntry } from "@talk/shared";
import { useId } from "react";

import { messages } from "../../i18n/index.ts";
import { Notes } from "./Notes.tsx";
import { Section } from "./Section.tsx";

const t = messages.frameworks;

export type Framework = Extract<CorpusEntry, { kind: "framework" }>;

/** F-30: the steps, an annotated example and a counter-example, under the framework's name. */
export function FrameworkSheet({
  framework,
  folded = false,
}: {
  framework: Framework;
  folded?: boolean;
}) {
  const topicId = useId();
  const [min, max] = framework.targetSeconds;
  return (
    <>
      <Section title={t.steps} folded={folded} open>
        <ol>
          {framework.steps.map((step) => (
            <li key={step.key}>
              <span className="label">{step.label}</span>
              <p>{step.guidance}</p>
            </li>
          ))}
        </ol>
      </Section>
      <Section title={t.useCases} folded={folded}>
        <ul>
          {framework.useCases.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <p>
          <span className="label">{t.targetLabel} : </span>
          <span>{t.target(min, max)}</span>
        </p>
      </Section>
      <Section title={t.example} folded={folded}>
        <p id={topicId} className="their-line">
          {framework.example.topic}
        </p>
        <ol className="examples" aria-labelledby={topicId}>
          {framework.steps.map((step) => (
            <li key={step.key}>
              <span className="label">{step.label} : </span>
              {framework.example.parts[step.key]}
            </li>
          ))}
        </ol>
      </Section>
      <Section title={t.counterExample} folded={folded}>
        <blockquote className="their-line">{framework.counterExample}</blockquote>
      </Section>
      <Notes title={messages.catalogue.notes} body={framework.body} folded={folded} />
    </>
  );
}
