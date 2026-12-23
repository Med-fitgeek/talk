// Turns an export of disputed evaluations into draft anchors (ADR 0013, "Contestation"). No text of
// the export is ever copied: corpus items are read again from content/, every other text is left for
// a fictional rewrite, and nothing is graded.
import {
  AnswerMode,
  type CorpusEntry,
  type DisputedCase,
  type DisputeExport,
  ProductionRegister,
  Register,
} from "@talk/shared";

export const REWRITE = "À RÉÉCRIRE";

export interface Draft {
  /** The anchor list it goes to, in packages/prompts/src/. */
  file: string;
  anchor: Record<string, unknown>;
}

export function draftAnchors(file: DisputeExport, corpus: readonly CorpusEntry[]): Draft[] {
  return file.cases.map((found, i) => draft(found, `dispute-${String(i + 1)}`, corpus));
}

function draft(found: DisputedCase, id: string, corpus: readonly CorpusEntry[]): Draft {
  const item = <K extends CorpusEntry["kind"]>(kind: K) =>
    corpus.find(
      (e): e is Extract<CorpusEntry, { kind: K }> =>
        e.kind === kind && found.itemIds.includes(e.id),
    );
  const register = found.prompt.constraints
    .find((c) => c.startsWith("register:"))
    ?.slice("register:".length);
  const answerMode = AnswerMode.parse(found.answerMode);
  // Refused by the anchor tests until someone grades it.
  const base = { id, use: "test", gradedBy: "claude-proposal" };

  if (found.exerciseType === "joute") {
    const persona = item("persona");
    return {
      file: "joute/anchors.ts",
      anchor: {
        ...base,
        persona: persona
          ? card(persona, [
              "id",
              "name",
              "role",
              "register",
              "hiddenGoal",
              "style",
              "aggressiveness",
            ])
          : REWRITE,
        exchanges: (found.joute?.exchanges ?? []).map(() => ({ line: REWRITE, answer: REWRITE })),
        disputedTurn: found.joute?.turn ?? null,
      },
    };
  }
  if (found.exerciseType === "speaking") {
    return {
      file: "structuration-evaluate/anchors.ts",
      anchor: {
        ...base,
        topicId: item("topic")?.id ?? REWRITE,
        answerMode,
        durationMs: found.metrics.durationMs ?? null,
        targetMs: found.metrics.targetMs ?? null,
        answer: REWRITE,
      },
    };
  }
  if (found.exerciseType === "production") {
    const word = item("word");
    const figure = item("figure");
    return {
      file: "production-evaluate/anchors.ts",
      anchor: {
        ...base,
        item: word
          ? card(word, ["kind", "id", "form", "definition"])
          : figure
            ? card(figure, ["kind", "id", "name", "definition"])
            : REWRITE,
        register: ProductionRegister.safeParse(register).data ?? REWRITE,
        answer: REWRITE,
      },
    };
  }
  // A drill; one from the notebook has no scenario of the corpus: all of it is rewritten.
  const scenario = item("scenario");
  return {
    file: "repartie-evaluate/anchors.ts",
    anchor: {
      ...base,
      scenario: scenario
        ? card(scenario, ["id", "register", "context", "theirLine"])
        : {
            id: REWRITE,
            register: Register.safeParse(register).data ?? REWRITE,
            context: REWRITE,
            theirLine: REWRITE,
          },
      imposedTechniqueId: item("technique")?.id ?? null,
      answer: REWRITE,
    },
  };
}

function card<T extends object>(item: T, keys: (keyof T)[]) {
  return Object.fromEntries(keys.map((key) => [key, item[key]]));
}
