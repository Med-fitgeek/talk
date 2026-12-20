---
name: grade-anchors
description: Grade new Talk evaluation anchors by blind double grading and consensus, or measure grader agreement with the user's reference grades. Use when anchors are added to a prompt or the grading model changes.
---

# Grade anchors

Circuit: `specs/docs/content-validation.md`, sections 4 and 5.

## Steps

1. Collect the anchors to grade (no `gradedBy`, or `claude-proposal`) and the prompt's rubric from `specs/docs/rubrics/`.
2. Dispatch two fresh subagents in parallel, each with the strongest available model and extended reasoning. Give each only: the rubric, the exercise (situation, register, imposed technique, time limit, measured latency) and the learner answer. Never give them existing grades, the other grader's output, or the evaluation prompt's output. Paste the rubric and the anchors into the subagent's prompt, and end it with: "Do not open any repository file; grade only from the input given." (the user's grades are in the repository, in `anchors.ts` and in the built prompt). Each returns, per criterion, a score and a one-line justification.
3. Merge per anchor:
   - every criterion within 1 point: keep the mean rounded down, set `gradedBy: "agent-consensus"`;
   - any criterion 2 points apart or more: leave the anchor ungraded and list it for the user with both justifications.
4. Write the grading report to `packages/prompts/src/<prompt>/grading/<date>.md`: per anchor, both grades, merged grade or escalation.
5. Pick the audit sample: at least 20 % of the `agent-consensus` anchors of this batch, at least 2, chosen at random. List it for the user. Done when the report holds grades, escalations and the audit sample.

## Agreement check (before first use, and after a model change)

Run steps 2 and 3 on the anchors with `gradedBy: "user"`, hiding their grades. Compare the merged grades with the user's. Pass when at least 90 % of criteria are within 1 point and no Ton or Effet criterion is 2 points off. Record the result in the grading report; on failure, stop and report to the user instead of grading new anchors.
