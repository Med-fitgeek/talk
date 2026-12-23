// The two questions of a test graded on the device: no chrono, no feedback (ADR 0012).
import { figureChoices } from "@talk/engine";
import type { CorpusEntry } from "@talk/shared";
import { useState } from "react";

import { messages } from "../../i18n/index.ts";

const t = messages.assessment;

type Sentence = Extract<CorpusEntry, { kind: "sentence" }>;
type Excerpt = Extract<CorpusEntry, { kind: "excerpt" }>;
type Figure = Extract<CorpusEntry, { kind: "figure" }>;

export function SentenceQuestion({
  item,
  onSubmit,
}: {
  item: Sentence;
  onSubmit: (answer: string) => void;
}) {
  const [text, setText] = useState("");
  return (
    <section className="card" aria-labelledby="sentence-title">
      <h1 id="sentence-title">{t.sentenceTitle}</h1>
      <p>{t.sentenceInstruction}</p>
      <blockquote className="their-line">{item.sentence}</blockquote>
      <p className="hint">{t.sentenceNature(item.partOfSpeech)}</p>
      <form
        className="fill"
        onSubmit={(event) => {
          event.preventDefault();
          if (text.trim() !== "") onSubmit(text.trim());
        }}
      >
        <label className="field">
          <span>{t.sentenceLabel}</span>
          <input
            type="text"
            autoFocus
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            value={text}
            onChange={(event) => {
              setText(event.target.value);
            }}
          />
        </label>
        <div className="actions foot">
          <button type="submit" className="button" disabled={text.trim() === ""}>
            {t.validate}
          </button>
          <button
            type="button"
            className="button button-ghost"
            onClick={() => {
              onSubmit("");
            }}
          >
            {t.unknown}
          </button>
        </div>
      </form>
    </section>
  );
}

export function ExcerptQuestion({
  item,
  corpus,
  onSubmit,
}: {
  item: Excerpt;
  corpus: readonly CorpusEntry[];
  onSubmit: (figureId: string) => void;
}) {
  // Only the figures the tests show: a near one outside them (parallelism next to anaphora) would
  // make a second right answer.
  const tested = new Set(corpus.flatMap((e) => (e.kind === "excerpt" ? [e.figure] : [])));
  const figures = corpus.filter((e): e is Figure => e.kind === "figure" && tested.has(e.id));
  // Drawn once: the choices must not move under the learner's finger.
  const [choices] = useState(() => {
    const figure = figures.find((f) => f.id === item.figure);
    return figure ? figureChoices(figure, figures, Math.random) : [];
  });
  return (
    <section className="card" aria-labelledby="excerpt-title">
      <h1 id="excerpt-title">{t.excerptTitle}</h1>
      <blockquote className="their-line">{item.text}</blockquote>
      <p>{t.excerptQuestion}</p>
      <div className="choices">
        {choices.map((id) => (
          <button
            key={id}
            type="button"
            className="button button-secondary"
            onClick={() => {
              onSubmit(id);
            }}
          >
            {figures.find((f) => f.id === id)?.name}
          </button>
        ))}
      </div>
    </section>
  );
}
