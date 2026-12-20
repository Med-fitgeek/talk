---
name: edit-prompt
description: Create or change a Talk prompt in packages/prompts, with its version bump and anchor tests. Use for any edit to a generation, evaluation, joute or anonymization prompt, or a model change.
---

# Edit a prompt

Rules live in `specs/docs/prompts.md`; follow all eight.

## Steps

1. Read the prompt, its output schema and its anchors. Run its tests to get a baseline score. Done when you have the current mean gap per criterion.
2. Make the change. If it can change grades or outputs, bump the id (`name@N` to `name@N+1`).
3. For an evaluation prompt, add an anchor for each behaviour the change targets, including disputed attempts exported from the app. Grade new anchors with the `grade-anchors` skill; calibration anchors are preferably graded by the user.
4. Run the prompt tests against the real API. Done when every anchor is within 1 point and the mean gap is under the threshold, and no criterion got worse than the baseline.
5. Report to the user: what changed, baseline versus new scores, cost per call if it moved.
