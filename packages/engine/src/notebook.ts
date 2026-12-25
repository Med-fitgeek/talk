// F-23: the variants of the notebook's entries, played as flash drills.
import { type Attempt, type CorpusEntry, type EscalierEntry, Register } from "@talk/shared";

export type ScenarioEntry = Extract<CorpusEntry, { kind: "scenario" }>;

const PREFIX = "carnet.";

export function variantId(entryKey: string, index: number): string {
  return `${PREFIX}${entryKey}.${String(index + 1)}`;
}

export function isNotebookScenarioId(id: string): boolean {
  return id.startsWith(PREFIX);
}

function scenarioOf(
  id: string,
  register: Register,
  context: string,
  theirLine: string,
): ScenarioEntry {
  return {
    kind: "scenario",
    id,
    module: "repartie",
    level: 1,
    version: 1,
    status: "validated",
    sources: [],
    body: "",
    register,
    // A notebook entry has a register only: a work register means work.
    setting: register.startsWith("pro-") ? "travail" : "quotidien",
    context,
    theirLine,
    suggestedTechniques: [],
  };
}

/** Every variant of these entries, as the drills draw them. */
export function notebookVariants(entries: readonly EscalierEntry[]): ScenarioEntry[] {
  return entries.flatMap(({ register, variants }) =>
    variants.map(({ id, context, theirLine }) => scenarioOf(id, register, context, theirLine)),
  );
}

/** How much more a variant of the first week weighs in a draw; to calibrate after use. */
export const FIRST_WEEK_WEIGHT = 5;
const FIRST_WEEK_MS = 7 * 24 * 3600 * 1000;

/** The weight of each variant of the notebook in a draw, by its id. */
export function notebookWeights(
  entries: readonly EscalierEntry[],
  now: Date,
): ReadonlyMap<string, number> {
  return new Map(
    entries.flatMap(({ createdAt, variants }) => {
      const weight = now.getTime() - createdAt.getTime() < FIRST_WEEK_MS ? FIRST_WEEK_WEIGHT : 1;
      return variants.map(({ id }) => [id, weight] as const);
    }),
  );
}

/**
 * The scenario a stored notebook drill answered, read from the attempt itself: its entry may have
 * been deleted. null for a drill of the corpus. The situation is the context, then their line.
 */
export function storedScenario({
  itemIds,
  prompt,
}: Pick<Attempt, "itemIds" | "prompt">): ScenarioEntry | null {
  const [id] = itemIds;
  // A notebook variant and a lesson's line are not scenarios of the corpus (F-23, ADR 0022).
  if (id === undefined || !(isNotebookScenarioId(id) || id.startsWith("lesson."))) return null;
  const cut = prompt.situation.lastIndexOf("\n");
  const register = Register.safeParse(
    prompt.constraints.find((c) => c.startsWith("register:"))?.slice("register:".length),
  );
  if (cut === -1 || !register.success) return null;
  return scenarioOf(
    id,
    register.data,
    prompt.situation.slice(0, cut),
    prompt.situation.slice(cut + 1),
  );
}
