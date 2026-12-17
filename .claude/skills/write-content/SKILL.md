---
name: write-content
description: Draft a Talk corpus item (technique, framework, word, figure, persona, scenario). Use when adding or revising anything under content/.
---

# Write a corpus item

Corpus items are the theory the app teaches. Claude drafts them; the user validates them.

## Steps

1. Read the item's schema in `packages/shared` (spec: `specs/content/schemas.md`; reference examples in `specs/content/examples/`) and one existing validated item of the same `kind`. Done when every required field of the schema is known.
2. Check the item does not already exist (`content/<kind>/`). If it does, revise it and bump `version` only for a change of meaning.
3. Write the item in French, `status: draft`, with:
   - a definition written in your own words, never copied from a dictionary or textbook;
   - examples using fictional people and companies only;
   - double quotes around any YAML value that contains " : " (French spacing before a colon), otherwise YAML reads it as a key;
   - every example consistent with the item's `register` and `level` from the module roadmap in `specs/docs/modules/`.
4. List each external source by key in `sources`, and add any new source to `content/SOURCES.md` with its licence.
5. Run `pnpm validate:content`. Done when it passes.
6. Show the user the draft and the points you are unsure about (meaning, nuance, register). The user moves it to `validated`.
