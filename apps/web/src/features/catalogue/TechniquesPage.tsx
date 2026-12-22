import {
  FRAMEWORK_STEPS,
  type ItemStatus,
  type ReviewState,
  TECHNIQUE_CARD_TYPE,
} from "@talk/engine";
import type { CorpusEntry } from "@talk/shared";
import { useState } from "react";

import { messages } from "../../i18n/index.ts";
import { type Framework, FrameworkSheet } from "./FrameworkSheet.tsx";
import { Notes } from "./Notes.tsx";

const t = messages.catalogue;
type Technique = Extract<CorpusEntry, { kind: "technique" }>;

export interface TechniquesPageProps {
  /** Unlocked techniques, by level then order (techniqueCatalogue). */
  catalogue: readonly Technique[];
  /** Unlocked frameworks, by level then order (frameworkCatalogue). */
  frameworks: readonly Framework[];
  states: readonly ReviewState[];
}

/**
 * T2.2b and T3.1, F-22 and F-30: the technique catalogue by level, then the frameworks, with each
 * item's sheet and status.
 */
export function TechniquesPage({ catalogue, frameworks, states }: TechniquesPageProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const statusOf = (id: string, cardType = TECHNIQUE_CARD_TYPE): ItemStatus =>
    states.find((s) => s.itemId === id && s.cardType === cardType)?.status ?? "new";
  const open = catalogue.find((technique) => technique.id === openId);
  const openFramework = frameworks.find((framework) => framework.id === openId);

  if (openFramework) {
    const status = statusOf(openFramework.id, FRAMEWORK_STEPS);
    return (
      <article className="card" aria-labelledby="framework-title">
        <button
          type="button"
          className="button button-secondary"
          onClick={() => {
            setOpenId(null);
          }}
        >
          {messages.frameworks.back}
        </button>
        <h2 id="framework-title">{openFramework.name}</h2>
        <p>
          <span className="label">{t.statusLabel} : </span>
          <span className={`badge badge-${status}`}>{messages.frameworks.status[status]}</span>
        </p>
        <FrameworkSheet framework={openFramework} />
      </article>
    );
  }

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
    <>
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
      <section className="card" aria-labelledby="frameworks-title">
        <h2 id="frameworks-title">{messages.frameworks.title}</h2>
        <p className="hint">{messages.frameworks.intro}</p>
        {frameworks.length === 0 && <p>{messages.frameworks.empty}</p>}
        <ul className="technique-list">
          {frameworks.map((framework) => {
            const status = statusOf(framework.id, FRAMEWORK_STEPS);
            return (
              <li key={framework.id}>
                <button
                  type="button"
                  className="technique-row"
                  onClick={() => {
                    setOpenId(framework.id);
                  }}
                >
                  <span className="technique-name">{framework.name}</span>
                  <span className={`badge badge-${status}`}>
                    {messages.frameworks.status[status]}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </>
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
      <Notes title={t.notes} body={technique.body} />
    </article>
  );
}
