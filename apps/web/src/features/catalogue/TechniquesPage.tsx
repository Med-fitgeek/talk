import { type ItemStatus, type ReviewState, TECHNIQUE_CARD_TYPE } from "@talk/engine";
import type { CorpusEntry } from "@talk/shared";
import { useState } from "react";

import { messages } from "../../i18n/index.ts";

const t = messages.catalogue;
type Technique = Extract<CorpusEntry, { kind: "technique" }>;

export interface TechniquesPageProps {
  /** Unlocked techniques, by level then order (techniqueCatalogue). */
  catalogue: readonly Technique[];
  states: readonly ReviewState[];
}

/** T2.2b, F-22: the technique catalogue, by level, with each technique's card and status. */
export function TechniquesPage({ catalogue, states }: TechniquesPageProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const statusOf = (id: string): ItemStatus =>
    states.find((s) => s.itemId === id && s.cardType === TECHNIQUE_CARD_TYPE)?.status ?? "new";
  const open = catalogue.find((technique) => technique.id === openId);

  if (open) {
    return (
      <TechniqueCard
        technique={open}
        status={statusOf(open.id)}
        onBack={() => {
          setOpenId(null);
        }}
      />
    );
  }

  const levels = [...new Set(catalogue.map((technique) => technique.level))];
  return (
    <section className="card" aria-labelledby="catalogue-title">
      <h2 id="catalogue-title">{t.title}</h2>
      <p className="hint">{t.intro}</p>
      {catalogue.length === 0 && <p>{t.empty}</p>}
      {levels.map((level) => (
        <section key={level} aria-labelledby={`level-${String(level)}`}>
          <h3 id={`level-${String(level)}`}>{t.level(level)}</h3>
          <ul className="technique-list">
            {catalogue
              .filter((technique) => technique.level === level)
              .map((technique) => (
                <li key={technique.id}>
                  <button
                    type="button"
                    className="technique-row"
                    onClick={() => {
                      setOpenId(technique.id);
                    }}
                  >
                    <span className="technique-name">{technique.name}</span>
                    <span className={`badge badge-${statusOf(technique.id)}`}>
                      {t.status[statusOf(technique.id)]}
                    </span>
                  </button>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </section>
  );
}

function TechniqueCard({
  technique,
  status,
  onBack,
}: {
  technique: Technique;
  status: ItemStatus;
  onBack: () => void;
}) {
  return (
    <article className="card" aria-labelledby="technique-title">
      <button type="button" className="button button-secondary" onClick={onBack}>
        {t.back}
      </button>
      <h2 id="technique-title">{technique.name}</h2>
      <p>
        <span className="label">{t.statusLabel} : </span>
        <span className={`badge badge-${status}`}>{t.status[status]}</span>
      </p>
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
      {technique.body.trim() !== "" && (
        <>
          <h3>{t.notes}</h3>
          {technique.body
            .split(/\n\s*\n/)
            .map((paragraph) => paragraph.trim())
            .filter((paragraph) => paragraph !== "")
            .map((paragraph) => (
              // The body is Markdown; inline code marks are dropped for reading.
              <p key={paragraph}>{paragraph.replaceAll("`", "")}</p>
            ))}
        </>
      )}
    </article>
  );
}
