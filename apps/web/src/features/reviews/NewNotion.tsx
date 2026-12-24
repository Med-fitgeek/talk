import type { ReviewItem } from "@talk/engine";

import { messages } from "../../i18n/index.ts";
import { FrameworkSheet } from "../catalogue/FrameworkSheet.tsx";

const t = messages.reviews;

function Lines({ title, lines }: { title: string; lines: readonly string[] }) {
  if (lines.length === 0) return null;
  return (
    <>
      <h4>{title}</h4>
      <ul>
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <p>
      <span className="label">{label} : </span>
      {value}
    </p>
  );
}

function Sheet({ item }: { item: ReviewItem }) {
  switch (item.kind) {
    case "framework":
      return (
        <>
          <h3>{item.name}</h3>
          <FrameworkSheet framework={item} />
        </>
      );
    case "technique": {
      const example = item.examples[0];
      return (
        <>
          <h3>{item.name}</h3>
          <Field label={t.principle} value={item.principle} />
          <Lines title={t.whenToUse} lines={item.whenToUse} />
          <Lines title={t.whenToAvoid} lines={item.whenToAvoid} />
          {example && (
            <>
              <h4>{t.example}</h4>
              <blockquote className="their-line quoted">{example.theirLine}</blockquote>
              <p>{example.answer}</p>
            </>
          )}
        </>
      );
    }
    case "word":
      return (
        <>
          <h3>{item.form}</h3>
          <p className="hint">
            {item.partOfSpeech}, {t.register[item.register]}
          </p>
          <Field label={t.definition} value={item.definition} />
          <Lines
            title={t.nuances}
            lines={item.nuances.map(({ other, difference }) => `${other} : ${difference}`)}
          />
          <Lines title={t.examples} lines={item.examples} />
          <Lines title={t.commonMistakes} lines={item.commonMistakes} />
        </>
      );
    case "figure":
      return (
        <>
          <h3>{item.name}</h3>
          <Field label={t.definition} value={item.definition} />
          <Field label={t.effect} value={item.effect} />
          <Field label={t.oralUse} value={item.oralUse} />
          <Lines
            title={t.examples}
            lines={[...item.classicExamples, ...item.conversationExamples]}
          />
          <Lines
            title={t.confusions}
            lines={item.confusions.map((c) => `${c.with} : ${c.difference}`)}
          />
        </>
      );
  }
}

/** The sheet of the day's new item, read before its first cards. */
export function NewNotion({ item, onContinue }: { item: ReviewItem; onContinue: () => void }) {
  return (
    <>
      <p className="tag">{t.newTitle[item.kind]}</p>
      <Sheet item={item} />
      <div className="foot sticky">
        <button type="button" className="button" onClick={onContinue}>
          {item.kind === "technique" || item.kind === "framework" ? t.toCard : t.toCards}
        </button>
      </div>
    </>
  );
}
