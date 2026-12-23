// F-21, ADR 0013: the joute, a few timed turns against a character, then one debrief.
import type { CorpusEntry, JouteDebrief, JouteTurnEvaluation, Register } from "@talk/shared";

import { drillTimeLimitSeconds } from "./flash-drill.ts";

export type PersonaEntry = Extract<CorpusEntry, { kind: "persona" }>;

/** Registers in the order they open, one per repartie level (01-repartie.md, roadmap). */
const REGISTERS: readonly Register[] = ["pro-assertif", "pro-diplomatique", "informel", "humour"];

export function unlockedRegisters(level: number): Register[] {
  return REGISTERS.slice(0, level);
}

/** 4 turns, 6 at level 5. */
export function jouteTurns(level: number): number {
  return level >= 5 ? 6 : 4;
}

/**
 * ADR 0014: when the line is not read aloud, the time left to read it before the chrono starts,
 * one second for 15 characters, between 3 and 10 s.
 */
export function readingDelayMs(line: string): number {
  return Math.min(10_000, Math.max(3000, Math.round((line.length * 1000) / 15)));
}

/** A character whose register is open, not one just met while others remain. */
export function pickPersona({
  corpus,
  level,
  recentPersonaIds,
  random,
}: {
  corpus: readonly CorpusEntry[];
  level: number;
  recentPersonaIds: readonly string[];
  /** Returns a number in [0, 1), like Math.random. */
  random: () => number;
}): PersonaEntry | null {
  const open = unlockedRegisters(level);
  const usable = corpus.filter(
    (entry): entry is PersonaEntry =>
      entry.kind === "persona" && entry.status === "validated" && open.includes(entry.register),
  );
  const fresh = usable.filter((entry) => !recentPersonaIds.includes(entry.id));
  const pool = fresh.length > 0 ? fresh : usable;
  return pool[Math.floor(random() * pool.length)] ?? null;
}

export interface Exchange {
  /** What the character says. */
  line: string;
  /** null until the turn is answered; empty when the time ran out without an answer. */
  answer: string | null;
}

export interface Joute {
  /** Links the attempts of the turns. */
  id: string;
  personaId: string;
  turns: number;
  /** Chrono of each turn: that of the drill at the same level. */
  timeLimitSeconds: number;
  exchanges: Exchange[];
}

/** Opens on one of the character's lines: the first turn costs no call. */
export function startJoute({
  id,
  persona,
  level,
  random,
}: {
  id: string;
  persona: PersonaEntry;
  level: number;
  random: () => number;
}): Joute {
  const { openingLines } = persona;
  const line = openingLines[Math.floor(random() * openingLines.length)] ?? "";
  return {
    id,
    personaId: persona.id,
    turns: jouteTurns(level),
    timeLimitSeconds: drillTimeLimitSeconds(level),
    exchanges: [{ line, answer: null }],
  };
}

export function answerTurn(joute: Joute, answer: string): Joute {
  const last = joute.exchanges.at(-1);
  if (last?.answer !== null) throw new Error("No turn waits for an answer");
  return { ...joute, exchanges: [...joute.exchanges.slice(0, -1), { ...last, answer }] };
}

/** The character's next line, after an answer and before the last turn. */
export function addReply(joute: Joute, line: string): Joute {
  if (joute.exchanges.at(-1)?.answer === null || joute.exchanges.length >= joute.turns) {
    throw new Error("No reply is expected");
  }
  return { ...joute, exchanges: [...joute.exchanges, { line, answer: null }] };
}

/** The joute is over and its debrief can be asked. */
export function isLastTurnAnswered(joute: Joute): boolean {
  return joute.exchanges.length === joute.turns && joute.exchanges.at(-1)?.answer !== null;
}

/** The joutes whose every turn left an attempt: one that was left does not count. */
export function completedJouteIds(
  attempts: readonly { joute?: { id: string; turn: number; turns: number } | undefined }[],
): string[] {
  const played = new Map<string, { turns: number; seen: Set<number> }>();
  for (const { joute } of attempts) {
    if (!joute) continue;
    const entry = played.get(joute.id) ?? { turns: joute.turns, seen: new Set<number>() };
    entry.seen.add(joute.turn);
    played.set(joute.id, entry);
  }
  return [...played].filter(([, { turns, seen }]) => seen.size === turns).map(([id]) => id);
}

/** The attempts of a whole joute, in the order of its turns; null while one is missing. */
export function storedJoute<A extends { joute?: { id: string; turn: number } | undefined }>(
  attempts: readonly (A & { joute?: { id: string; turn: number; turns: number } | undefined })[],
  jouteId: string,
): A[] | null {
  if (!completedJouteIds(attempts).includes(jouteId)) return null;
  return attempts
    .filter((a) => a.joute?.id === jouteId)
    .sort((a, b) => (a.joute?.turn ?? 0) - (b.joute?.turn ?? 0));
}

/** What each turn's attempt keeps of the debrief, in the order of the turns. */
export function turnEvaluations(debrief: JouteDebrief): JouteTurnEvaluation[] {
  const { rubricVersion, tip, privacyFlag, bestVersion } = debrief;
  return debrief.turns.map(({ turn, criteria, detectedTechniques }) => ({
    rubricVersion,
    criteria,
    detectedTechniques,
    tip,
    privacyFlag,
    ...(turn === bestVersion.turn
      ? { betterVersion: { technique: bestVersion.technique, text: bestVersion.text } }
      : {}),
  }));
}
