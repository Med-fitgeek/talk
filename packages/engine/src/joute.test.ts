import type { CorpusEntry, JouteDebrief } from "@talk/shared";
import { describe, expect, test } from "vitest";

import {
  addReply,
  answerTurn,
  completedJouteIds,
  isLastTurnAnswered,
  jouteTurns,
  pickPersona,
  readingDelayMs,
  storedJoute,
  turnEvaluations,
  startJoute,
} from "./joute.ts";

const persona = (id: string, register: string, over = {}) =>
  ({
    kind: "persona",
    id: `persona.${id}`,
    module: "repartie",
    level: 1,
    status: "validated",
    register,
    openingLines: ["Première.", "Seconde."],
    ...over,
  }) as unknown as CorpusEntry;

const corpus = [
  persona("client", "pro-assertif"),
  persona("manager", "pro-assertif"),
  persona("collegue", "pro-diplomatique"),
  persona("ami", "informel"),
  persona("brouillon", "pro-assertif", { status: "draft" }),
];

const first = () => {
  const entry = pickPersona({ corpus, recentPersonaIds: [], random: () => 0 });
  if (!entry) throw new Error("no persona");
  return entry;
};

const pick = (recent: string[] = [], random = () => 0) =>
  pickPersona({ corpus, recentPersonaIds: recent, random })?.id;

describe("the joute (F-21, ADR 0013)", () => {
  test("offers any validated character from level 1, a recent one last (ADR 0019)", () => {
    expect(pick([], () => 0.99)).toBe("persona.ami");
    expect(pick(["persona.client"])).toBe("persona.manager");
    expect(pick(corpus.map((entry) => entry.id))).toBe("persona.client");
    expect(pickPersona({ corpus: [], recentPersonaIds: [], random: () => 0 })).toBeNull();
  });

  test("draws an everyday character 70 % of the time", () => {
    const settings = [
      persona("chef", "pro-assertif", { setting: "travail" }),
      persona("oncle", "informel", { setting: "quotidien" }),
    ];
    const at = (value: number) =>
      pickPersona({ corpus: settings, recentPersonaIds: [], random: () => value })?.id;
    expect(at(0.69)).toBe("persona.oncle");
    expect(at(0.7)).toBe("persona.chef");
  });

  test("has 4 turns, 6 at level 5", () => {
    expect([1, 2, 4, 5].map(jouteTurns)).toEqual([4, 4, 4, 6]);
  });

  test("runs turn by turn with the chrono of the drill, a silent turn included", () => {
    const personaEntry = first();
    let joute = startJoute({ id: "j1", persona: personaEntry, level: 1, random: () => 0.9 });
    expect(joute).toMatchObject({ turns: 4, timeLimitSeconds: 20, personaId: "persona.client" });
    expect(joute.exchanges).toEqual([{ line: "Seconde.", answer: null }]);
    expect(
      startJoute({ id: "j2", persona: personaEntry, level: 2, random: () => 0 }),
    ).toMatchObject({ timeLimitSeconds: 15 });

    for (const answer of ["Oui.", "", "Non."]) {
      joute = answerTurn(joute, answer);
      expect(isLastTurnAnswered(joute)).toBe(false);
      joute = addReply(joute, "Et alors ?");
    }
    joute = answerTurn(joute, "Voilà.");
    expect(isLastTurnAnswered(joute)).toBe(true);
    expect(joute.exchanges.map((e) => e.answer)).toEqual(["Oui.", "", "Non.", "Voilà."]);
  });

  test("refuses an answer or a reply out of turn", () => {
    const joute = startJoute({ id: "j1", persona: first(), level: 1, random: () => 0 });
    expect(() => addReply(joute, "Trop tôt.")).toThrow();
    expect(() => answerTurn(answerTurn(joute, "Un."), "Deux.")).toThrow();
  });

  test("counts a joute only when every turn left an attempt", () => {
    const turn = (id: string, n: number) => ({ joute: { id, turn: n, turns: 4 } });
    const attempts = [
      ...[1, 2, 3, 4].map((n) => turn("finie", n)),
      ...[1, 2, 3].map((n) => turn("quittee", n)),
      turn("doublon", 1),
      turn("doublon", 1),
      turn("doublon", 2),
      turn("doublon", 3),
      { joute: undefined },
    ];
    expect(completedJouteIds(attempts)).toEqual(["finie"]);
  });
});

describe("the debrief of a stored joute", () => {
  const turn = (n: number, id = "j") => ({ joute: { id, turn: n, turns: 4 }, n });

  test("is asked for the turns of a whole joute, in order", () => {
    const attempts = [turn(3), turn(1), turn(4), turn(2), turn(1, "autre")];
    expect(storedJoute(attempts, "j")?.map((a) => a.n)).toEqual([1, 2, 3, 4]);
    expect(storedJoute(attempts, "autre")).toBeNull();
  });

  test("gives each turn its grades, the tip, and the better version to the weakest", () => {
    const criteria = { pertinence: { score: 1, justification: "J" } };
    const graded = (n: number) => ({ turn: n, criteria, detectedTechniques: [] });
    const [first, second] = turnEvaluations({
      rubricVersion: "repartie-v1",
      turns: [graded(1), graded(2)],
      bestVersion: { turn: 2, technique: "technique.a", text: "Mieux." },
      tip: "Une piste.",
      privacyFlag: false,
    } as unknown as JouteDebrief);
    expect(first).toEqual({
      rubricVersion: "repartie-v1",
      criteria,
      detectedTechniques: [],
      tip: "Une piste.",
      privacyFlag: false,
    });
    expect(second?.betterVersion).toEqual({ technique: "technique.a", text: "Mieux." });
  });
});

describe("readingDelayMs (ADR 0014)", () => {
  test("gives one second for 15 characters of the line", () => {
    expect(readingDelayMs("a".repeat(90))).toBe(6000);
    expect(readingDelayMs("a".repeat(100))).toBe(6667);
  });

  test("stays between 3 and 10 seconds", () => {
    expect(readingDelayMs("Et alors ?")).toBe(3000);
    expect(readingDelayMs("a".repeat(600))).toBe(10_000);
  });
});
