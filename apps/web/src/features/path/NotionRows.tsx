// The words or figures of a level, one row each, with the lesson one tap away (ADR 0020).
import { discovery, type LevelStep, lessonOf, notionStep, type ReviewItem } from "@talk/engine";
import type { ReviewState } from "@talk/engine";
import type { CorpusEntry, NotionPathData } from "@talk/shared";
import { useState } from "react";

import { messages } from "../../i18n/index.ts";
import { Icon } from "../exercise/Icon.tsx";
import type { ExerciseChoice } from "./Exercise.tsx";

const t = messages.path;
/** A level holds up to sixty: the first ones show, the others on demand. */
const SHOWN = 9;

export interface NotionRowsProps {
  step: LevelStep;
  module: "vocabulaire" | "figures";
  corpus: readonly CorpusEntry[];
  items: readonly ReviewItem[];
  states: readonly ReviewState[];
  notionPaths: readonly NotionPathData[];
  onTrain: (choice: ExerciseChoice) => void;
}

export function NotionRows(props: NotionRowsProps) {
  const { step, module, corpus, items, states, notionPaths, onTrain } = props;
  const [all, setAll] = useState(false);
  const labels = module === "figures" ? messages.catalogue.status : messages.frameworks.status;
  const ids = new Set(step.items.map(({ item }) => item.id));
  const next = discovery({ items, states, now: new Date(), itemIds: ids });
  const shown = all ? step.items : step.items.slice(0, SHOWN);

  /** What a row opens, and the words that say it; null when there is nothing to open. */
  function open(id: string, seen: boolean): { label: string; choice: ExerciseChoice } | null {
    if (step.state === "locked" || !lessonOf(corpus, id)) return null;
    const path = notionPaths.find((p) => p.itemId === id);
    if (path && notionStep(path.done) !== null) {
      return { label: t.lessonResume, choice: { format: "notion", itemId: id } };
    }
    if (seen) return { label: t.lesson, choice: { format: "lesson", itemId: id } };
    return next?.kind === "today" && next.itemId === id
      ? { label: t.lessonStart, choice: { format: "notion", itemId: id } }
      : null;
  }

  return (
    <>
      <ul className="notions">
        {shown.map(({ item, status }) => {
          const name = item.kind === "word" ? item.form : item.name;
          const target = open(item.id, status !== "new");
          const row = (
            <>
              <span className="glyph" aria-hidden="true">
                {name.charAt(0).toUpperCase()}
              </span>
              <span className="row-body">
                <span className="row-name">{name}</span>{" "}
                <span className="row-detail">{labels[status]}</span>
                {target && <span className="row-action"> · {target.label}</span>}
              </span>
            </>
          );
          return (
            <li key={item.id}>
              {target ? (
                <button
                  type="button"
                  className="row"
                  onClick={() => {
                    onTrain(target.choice);
                  }}
                >
                  {row}
                  <Icon name="next" />
                </button>
              ) : (
                <div className="row">{row}</div>
              )}
            </li>
          );
        })}
      </ul>
      {shown.length < step.items.length && (
        <button
          type="button"
          className="button button-ghost"
          onClick={() => {
            setAll(true);
          }}
        >
          {t.showAll(step.items.length)}
        </button>
      )}
    </>
  );
}
