// ADR 0020: a recording is heard again from memory and never leaves the screen.
import type { NewAttempt } from "@talk/shared";
import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { newAttempt as drillAttempt } from "../feedback/Feedback.tsx";
import { newTurnAttempt } from "../joute/stored-joute.ts";
import { newAttempt as productionAttempt } from "../production/ProductionFeedback.tsx";
import { newAttempt as talkAttempt } from "../speaking/TalkFeedback.tsx";
import { Replay, type SpokenRecording } from "./Replay.tsx";

const recording: SpokenRecording = {
  audio: new Blob(["son"], { type: "audio/webm" }),
  durationMs: 7400,
};

test("the address of the recording is revoked when the screen is left", () => {
  const create = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:one");
  const revoke = vi.spyOn(URL, "revokeObjectURL").mockReturnValue();
  const view = render(<Replay recording={recording} />);
  expect(screen.getByRole("button", { name: "Réécouter ma réponse" })).toBeInTheDocument();
  expect(screen.getByText("7 s")).toBeInTheDocument();
  expect(create).toHaveBeenCalledWith(recording.audio);
  view.unmount();
  expect(revoke).toHaveBeenCalledWith("blob:one");
});

// Attempts are what the device keeps and what an export carries.
test("no exercise stores its recording", () => {
  const drill = drillAttempt(
    {
      scenario: {
        id: "scenario.a",
        context: "Contexte.",
        theirLine: "Alors ?",
        register: "informel",
      },
      timeLimitSeconds: 20,
      techniques: [],
      imposedTechniqueId: null,
      imposedFramework: null,
    },
    {
      answerMode: "voice",
      answerText: "Oui.",
      transcript: null,
      metrics: { latencyMs: 900, wordsPerMinute: 120 },
      recording,
    },
  );
  const turn = newTurnAttempt(
    {
      persona: { id: "persona.a", name: "Alex", register: "informel" },
      joute: { id: "j", turn: 1, turns: 4 },
      line: "Alors ?",
      timeLimitSeconds: 20,
    } as unknown as Parameters<typeof newTurnAttempt>[0],
    {
      answerMode: "voice",
      answerText: "Oui.",
      transcript: null,
      metrics: { latencyMs: 900, wordsPerMinute: 120 },
      recording,
    },
  );
  const production = productionAttempt(
    { id: "word.jalon", kind: "word", form: "jalon", definition: "Repère." } as Parameters<
      typeof productionAttempt
    >[0],
    "courant",
    { answerMode: "voice", answerText: "Oui.", transcript: null, wordsPerMinute: 120, recording },
    undefined,
  );
  const talk = talkAttempt(
    {
      framework: { id: "framework.prep", name: "PREP" },
      topic: { id: "topic.a", question: "Pourquoi ?" },
    } as Parameters<typeof talkAttempt>[0],
    {
      answerMode: "voice",
      answerText: "Oui.",
      transcript: null,
      metrics: {
        latencyMs: null,
        wordsPerMinute: null,
        durationMs: 1000,
        targetMs: 60_000,
        cutAtLimit: false,
      },
      recording,
    },
  );
  for (const attempt of [drill, turn, production, talk] satisfies NewAttempt[]) {
    expect(Object.values(attempt)).not.toContain(recording);
    expect(JSON.stringify(attempt)).not.toContain("audio");
    expect("recording" in attempt).toBe(false);
  }
});
