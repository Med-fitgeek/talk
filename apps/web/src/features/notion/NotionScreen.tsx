// The path of one notion, resolved from the corpus and what is stored about it.
import { lessonOf, nameCardType, type ReviewState, TECHNIQUE_CARD_TYPE } from "@talk/engine";
import type { CorpusEntry, NotionPathData } from "@talk/shared";

import { type ApiClient, api } from "../../api/client.ts";
import {
  type FigureLesson,
  type Notion,
  NotionPath,
  type NotionPathProps,
  type TechniqueLesson,
} from "./NotionPath.tsx";

export type NotionScreenProps = Pick<
  NotionPathProps,
  | "level"
  | "unlocked"
  | "lessonOnly"
  | "answerMode"
  | "onAnswerModeChange"
  | "store"
  | "onQuit"
  | "onFinished"
  | "random"
> & {
  client?: Pick<ApiClient, "evaluate" | "transcribe">;
  corpus: readonly CorpusEntry[];
  itemId: string;
  paths: readonly NotionPathData[];
  states: readonly ReviewState[];
  onProgress: (itemId: string, done: number) => void;
  onProduction: (itemId: string, cardType: string, valid: boolean, at: Date) => void;
};

export function NotionScreen({
  corpus,
  itemId,
  paths,
  states,
  onProgress,
  onProduction,
  client = api,
  ...rest
}: NotionScreenProps) {
  const notion = notionOf(corpus, itemId);
  if (!notion) return null;
  const cardType = notion.kind === "figure" ? nameCardType("figure") : TECHNIQUE_CARD_TYPE;
  return (
    <NotionPath
      {...rest}
      client={client}
      notion={notion}
      corpus={corpus}
      done={paths.find((path) => path.itemId === itemId)?.done ?? 0}
      acquired={states.some(
        (s) => s.itemId === itemId && s.cardType === cardType && s.status === "acquired",
      )}
      onStepDone={(done) => {
        onProgress(itemId, done);
      }}
      onProduction={(valid, at) => {
        onProduction(itemId, cardType, valid, at);
      }}
    />
  );
}

function notionOf(corpus: readonly CorpusEntry[], itemId: string): Notion | null {
  const lesson = lessonOf(corpus, itemId);
  const entry = corpus.find((e) => e.id === itemId);
  if (!lesson) return null;
  if (entry?.kind === "figure") {
    return { kind: "figure", figure: entry, lesson: lesson as FigureLesson };
  }
  if (entry?.kind !== "technique") return null;
  return { kind: "technique", technique: entry, lesson: lesson as TechniqueLesson };
}
