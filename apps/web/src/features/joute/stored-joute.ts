// The attempts of a joute's turns, and the debrief asked from them: at once after the last answer,
// or again later when it failed (ADR 0013).
import { type PersonaEntry, storedJoute, turnEvaluations } from "@talk/engine";
import type {
  AttemptUpdate,
  Attempt,
  CorpusEntry,
  JouteDebrief,
  JouteRequest,
  NewAttempt,
  TechniqueCard,
} from "@talk/shared";

import type { ApiClient, EvaluateHandlers } from "../../api/client.ts";
import { messages } from "../../i18n/index.ts";
import type { DrillAnswer } from "../flash-drill/FlashDrill.tsx";

const MAX_ANSWER_LENGTH = 2000;
const MAX_TECHNIQUES = 20;

export interface Turn {
  persona: PersonaEntry;
  joute: { id: string; turn: number; turns: 4 | 6 };
  line: string;
  timeLimitSeconds: number;
}

/** The character's line is the situation of the attempt: the debrief is rebuilt from there. */
export function newTurnAttempt(
  { persona, joute, line, timeLimitSeconds }: Turn,
  answer: DrillAnswer,
): NewAttempt {
  return {
    sessionId: null,
    exerciseType: "joute",
    itemIds: [persona.id],
    joute,
    prompt: {
      situation: line,
      instruction: messages.joute.against(persona.name),
      constraints: [`register:${persona.register}`, `timeLimitSeconds:${String(timeLimitSeconds)}`],
    },
    answerMode: answer.answerMode,
    answerText: answer.answerText,
    transcript: answer.transcript,
    metrics: answer.metrics,
    evaluation: null,
    selfEvaluation: null,
    disputed: false,
    promptVersion: null,
    rubricVersion: null,
    model: null,
  };
}

export function jouteRequest(
  persona: PersonaEntry,
  turns: 4 | 6,
  timeLimitSeconds: number,
  techniques: readonly TechniqueCard[],
  exchanges: readonly { line: string; answer: string | null }[],
): JouteRequest {
  const { id, name, role, register, hiddenGoal, style, aggressiveness } = persona;
  return {
    persona: { id, name, role, register, hiddenGoal, style, aggressiveness },
    turns,
    timeLimitSeconds,
    techniques: techniques
      .slice(0, MAX_TECHNIQUES)
      .map(({ id, name, principle, whenToUse, whenToAvoid }) => ({
        id,
        name,
        principle,
        whenToUse,
        whenToAvoid,
      })),
    exchanges: exchanges.map(({ line, answer }) => ({
      line,
      answer: (answer ?? "").slice(0, MAX_ANSWER_LENGTH),
    })),
  };
}

export interface Debrief {
  debrief: JouteDebrief;
  /** What to add to each turn's attempt. */
  changes: { id: string; changes: AttemptUpdate }[];
}

/** Debriefs the stored turns of one whole joute; `attempts` may hold others. */
export async function debriefJoute(
  corpus: readonly CorpusEntry[],
  attempts: readonly Attempt[],
  jouteId: string,
  techniques: readonly TechniqueCard[],
  client: Pick<ApiClient, "joute">,
  handlers?: EvaluateHandlers,
): Promise<Debrief> {
  const turns = storedJoute<Attempt>(attempts, jouteId);
  const first = turns?.[0];
  const persona = corpus.find((e) => e.id === first?.itemIds[0]);
  if (!turns || !first?.joute || persona?.kind !== "persona") {
    throw new Error(`No whole joute ${jouteId}`);
  }
  const limit = first.prompt.constraints.find((c) => c.startsWith("timeLimitSeconds:"));
  const request = jouteRequest(
    persona,
    first.joute.turns,
    Number(limit?.split(":")[1] ?? 20),
    techniques,
    turns.map((t) => ({ line: t.prompt.situation, answer: t.answerText })),
  );
  const done = await client.joute(request, handlers);
  if (done.kind !== "debrief") throw new Error("Expected a debrief");
  const { promptVersion, rubricVersion, model } = done;
  return {
    debrief: done.debrief,
    changes: turnEvaluations(done.debrief).flatMap((evaluation, index) => {
      const attempt = turns[index];
      return attempt
        ? [{ id: attempt.id, changes: { evaluation, promptVersion, rubricVersion, model } }]
        : [];
    }),
  };
}
