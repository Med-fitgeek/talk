import type { CorpusEntry } from "@talk/shared";
import { useId } from "react";

import { messages } from "../../i18n/index.ts";
import { Notes } from "./Notes.tsx";

const t = messages.frameworks;

export type Framework = Extract<CorpusEntry, { kind: "framework" }>;

/** F-30: the steps, an annotated example and a counter-example, under the framework's name. */
export function FrameworkSheet({ framework }: { framework: Framework }) {
  const topicId = useId();
  const [min, max] = framework.targetSeconds;
  return (
    <>
      <h3>{t.steps}</h3>
      <ol>
        {framework.steps.map((step) => (
          <li key={step.key}>
            <span className="label">{step.label}</span>
            <p>{step.guidance}</p>
          </li>
        ))}
      </ol>
      <h3>{t.useCases}</h3>
      <ul>
        {framework.useCases.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <p>
        <span className="label">{t.targetLabel} : </span>
        <span>{t.target(min, max)}</span>
      </p>
      <h3>{t.example}</h3>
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
      <h3>{t.counterExample}</h3>
      <blockquote className="their-line">{framework.counterExample}</blockquote>
      <Notes title={messages.catalogue.notes} body={framework.body} />
    </>
  );
}
