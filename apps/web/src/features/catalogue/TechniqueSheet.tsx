import type { CorpusEntry } from "@talk/shared";

import { messages } from "../../i18n/index.ts";
import { Notes } from "./Notes.tsx";

const t = messages.catalogue;

export type Technique = Extract<CorpusEntry, { kind: "technique" }>;

/** F-22: what a technique is for, when to avoid it, and its annotated examples. */
export function TechniqueSheet({ technique }: { technique: Technique }) {
  return (
    <>
      <p>
        <span className="label">{t.principle} : </span>
        {technique.principle}
      </p>
      <h3>{t.whenToUse}</h3>
      <ul>
        {technique.whenToUse.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <h3>{t.whenToAvoid}</h3>
      <ul>
        {technique.whenToAvoid.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <h3>{t.examples}</h3>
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
      <Notes title={t.notes} body={technique.body} />
    </>
  );
}
