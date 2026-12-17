---
name: new-exercise-type
description: Design and add a new Talk exercise type (format, prompt, rubric, scheduling). Use when creating or reshaping an exercise format in any module.
---

# Add an exercise type

## Steps

1. Run the `grilling` skill on the exercise idea with the user. Done when objective, prompt, constraint, rubric and module level are settled.
2. Check the design against every one of the eight rules in `specs/docs/pedagogy.md`. Write a table: rule, how the exercise satisfies it. Done when no row is empty.
3. Pick an existing rubric from `specs/docs/rubrics/` or write a new versioned one. A new rubric needs anchors before step 5 ends.
4. Add the type to `ExerciseType` in `packages/shared`, its pure logic (scoring, metrics, acquisition rules, scheduling effects) to `packages/engine`, test-first with the `tdd` skill.
5. Add its prompt with the `edit-prompt` skill.
6. Add the UI in `apps/web`, then register the type in session composition.
7. Update the module roadmap in `specs/docs/modules/` and `specs/CONTEXT.md` if a new term appeared (commit those in the `specs` submodule). Done when docs, types, engine, prompt and UI all name the type identically.
