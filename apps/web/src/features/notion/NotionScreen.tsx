// The path of one notion, resolved from the corpus and what is stored about it.
import { lessonOf, nameCardType, type ReviewState } from "@talk/engine";
import type { CorpusEntry, NotionPathData } from "@talk/shared";

import { type ApiClient, api } from "../../api/client.ts";
import {
  type FigureEntry,
  type LessonEntry,
  NotionPath,
  type NotionPathProps,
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
  const lesson = lessonOf(corpus, itemId) as LessonEntry | null;
  const figure = corpus.find(
    (entry): entry is FigureEntry => entry.kind === "figure" && entry.id === itemId,
  );
  if (!lesson || !figure) return null;
  const cardType = nameCardType("figure");
  return (
    <NotionPath
      {...rest}
      client={client}
      lesson={lesson}
      figure={figure}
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
