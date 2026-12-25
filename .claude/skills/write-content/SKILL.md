---
name: write-content
description: Draft a Talk corpus item (technique, framework, word, figure, persona, scenario, topic, sentence, excerpt, introduction). Use when adding or revising anything under content/.
---

# Write a corpus item

Corpus items are the theory the app teaches. Claude drafts them; the user validates them.

## Steps

1. Read the item's schema in `packages/shared` (spec: `specs/content/schemas.md`; reference examples in `specs/content/examples/`) and one existing validated item of the same `kind`. Done when every required field of the schema is known.
2. Check the item does not already exist (`content/<kind>/`). If it does, revise it and bump `version` only for a change of meaning.
3. Write the item in French, `status: draft`, with:
   - a definition written in your own words, never copied from a dictionary or textbook, after checking the meaning (and, for a word, the register marking) of every item in at least one reference (CNRTL / TLFi, Wiktionnaire); list the URLs checked per item in your hand-off note, not in the item;
   - every criterion of the content charter in `specs/docs/content-validation.md` (section 1), since the reviewer checks against it;
   - examples using fictional people and companies only;
   - double quotes around any YAML value that contains " : " (French spacing before a colon), otherwise YAML reads it as a key;
   - « tu » whenever the text addresses the learner, contexts and questions included (ADR 0013); lines said by a character keep the form of address the situation calls for;
   - every example consistent with the item's `register` and `level` from the module roadmap in `specs/docs/modules/`.
     A `topic` has no definition or examples: it is one open question a learner can speak on for 60 seconds without specialist knowledge, said as a person would ask it, in a professional or personal context of the charter, never about politics, religion or health, naming nobody and nothing real (checklist row `topic`). Vary the `theme`. Its module is `structuration`.
     An `introduction` presents one level of the vocabulary or figure path in 60 to 100 words, says what it covers and why it helps when speaking, and states nothing that the validated items of the level or the module spec do not (checklist row `introduction`).
     Test items (ADR 0012: `sentence`, `excerpt`, and `scenario` or `topic` with `form`) are never near-duplicates of training content and are of comparable difficulty in the three forms. A `sentence` has one vague passage between brackets, enough context to make it precise, and `accepted` dictionary forms that each fit in place once agreed. An `excerpt` shows its figure and no other, and reuses no example of the figure sheets.
4. List each external source by key in `sources`, and add any new source to `content/SOURCES.md` with its licence.
5. Run `pnpm validate:content`. Done when it passes.
6. Hand the item to the `review-content` skill, run in a fresh subagent. Pass it the item path only, never your reasoning. Done when the review verdict is recorded; apply `fix` verdicts and resubmit, at most twice.
