// Anchor test of the joute debrief, and one live reply of a character (see harness.ts).
import { resolve } from "node:path";

import { loadCorpus, validatedEntries } from "@talk/corpus";
import {
  JOUTE_ANCHORS,
  JOUTE_ID,
  type JouteAnchor,
  buildJouteDebriefPrompt,
  buildJouteReplyPrompt,
  replyOf,
} from "@talk/prompts";
import type { JouteRequest, TechniqueCard } from "@talk/shared";
import { describe, expect, test } from "vitest";

import { API_KEY, EVAL_API_URL, RUN, checkGrades, gradeDebrief, playReply } from "./harness.ts";

async function levelOneTechniques(): Promise<TechniqueCard[]> {
  const corpus = await loadCorpus(resolve(import.meta.dirname, "../../../../content"));
  return validatedEntries(corpus).flatMap((entry) =>
    entry.kind === "technique" && entry.level === 1
      ? [
          {
            id: entry.id,
            name: entry.name,
            principle: entry.principle,
            whenToUse: entry.whenToUse,
            whenToAvoid: entry.whenToAvoid,
          },
        ]
      : [],
  );
}

function requestFor(anchor: JouteAnchor, techniques: TechniqueCard[]): JouteRequest {
  return {
    persona: anchor.persona,
    turns: 4,
    timeLimitSeconds: 20,
    techniques,
    exchanges: anchor.exchanges,
  };
}

const tests = JOUTE_ANCHORS.filter((a) => a.use === "test");

describe.skipIf(!RUN)("joute anchors (real API)", () => {
  test("test anchors are graded by the user or by consensus", () => {
    const ungraded = tests.filter((a) => a.gradedBy !== "user" && a.gradedBy !== "agent-consensus");
    expect(ungraded.map((a) => a.id)).toEqual([]);
    expect(API_KEY || EVAL_API_URL, "Set ANTHROPIC_API_KEY or EVAL_API_URL").not.toBe("");
  });

  test("every turn is graded within 1 point, mean gap under 0.5 per criterion", async () => {
    const techniques = await levelOneTechniques();
    const turns: { id: string; grades: object }[] = [];
    const outputs: Parameters<typeof checkGrades>[0]["outputs"] = [];
    // One joute at a time: each debrief is long, and parallel calls hit the concurrency limit.
    for (const anchor of tests) {
      const request = requestFor(anchor, techniques);
      const { evaluation, model, costMicroUsd } = await gradeDebrief(
        anchor.id,
        request,
        buildJouteDebriefPrompt(request),
      );
      console.log(JSON.stringify(evaluation, null, 2));
      let cost = costMicroUsd;
      anchor.grades.forEach((grades, index) => {
        // A silent turn is set to 0 by the app, whatever the model says: nothing to test.
        if (anchor.exchanges[index]?.answer === "") return;
        turns.push({ id: `${anchor.id}#T${String(index + 1)}`, grades });
        outputs.push({
          evaluation: { criteria: evaluation.turns[index]?.criteria ?? {} },
          model,
          // The cost of a debrief is counted once.
          costMicroUsd: cost,
        });
        cost = costMicroUsd === null ? null : 0;
      });
    }
    await checkGrades({ promptId: JOUTE_ID, promptDir: "joute", anchors: turns, outputs });
  }, 300_000);

  test("the character answers with one short line", async () => {
    const anchor = tests[0];
    if (!anchor) throw new Error("no test anchor");
    const request = {
      ...requestFor(anchor, await levelOneTechniques()),
      exchanges: anchor.exchanges.slice(0, 1),
    };
    const { text, cost } = await playReply(request, buildJouteReplyPrompt(request));
    console.log(`reply (${(cost / 1e6).toFixed(4)} $): ${text}`);
    const reply = replyOf(text);
    expect(reply).not.toBeNull();
    expect(reply?.split(/\s+/).length).toBeLessThanOrEqual(45);
    expect(reply).not.toContain(anchor.persona.hiddenGoal);
  }, 60_000);
});
