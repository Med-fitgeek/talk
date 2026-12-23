---
name: review-content
description: Independently review Talk corpus items in status draft and give each an accept, fix or escalate verdict. Use after write-content, on a batch of drafts, or to re-review items an audit flagged.
---

# Review corpus items

You are the reviewer in the circuit of `specs/docs/content-validation.md`. You judge as the user would, using the content charter (section 1) and the checklist (section 3). Run in a fresh subagent: your input is item paths, never the drafter's reasoning. Read only the item files named in your input and the spec files of step 1; never open an answer key or other corpus items, except as step 3 says for test items.

## Steps

1. Read `specs/docs/content-validation.md`, the item schema in `packages/shared`, and the roadmap of each item's module in `specs/docs/modules/`.
2. For each item, check every charter criterion and every checklist row for its `kind`. Verify meaning against references by fetching them (CNRTL / TLFi at cnrtl.fr, Wiktionnaire; two sources for a figure). Done for an item when each checklist row has a result and each point of meaning cites a URL. A `topic` is a question, with no point of meaning to look up: judge it on the charter and its checklist row, with no reference.
3. Test items (`sentence`, `excerpt`, and any item with `form`, `specs/docs/adr/0012-test-de-depart-et-bilans.md`): they are level 1, and scenarios take all four registers whatever the roadmap says. Apply the rows `sentence`, `excerpt` and "Élément de test". For near-duplicates, read the training content only: `content/scenario/`, `content/topic/`, the `vagueSentence` lines of `content/word/`, and `content/figure/` for the examples an excerpt must not reuse. Compare difficulty across the items of the batch.
4. Give a verdict per item:
   - `accept`: every row passes;
   - `fix`: name the defect and the exact correction expected;
   - `escalate`: a doubt on meaning, register or tone that the references do not settle; state the question for the user.
5. Write the report to `content/reviews/<date>-<batch>.md`: per item, verdict, checklist results, references, corrections. For `accept` items, set `status: validated`, `validatedBy: agent`, `validatedAt: <today>`; touch nothing else in the item.
6. Run `pnpm validate:content`. Done when it passes and every reviewed item has a verdict in the report.

Back every `fix` or `escalate` on meaning or nuance with a reference that supports it; an objection the references do not support is not a defect. In a second round you receive the first-round report: check the corrections, and raise a new defect only with a citation.

Accept only what you would defend to the user line by line; a doubt is an `escalate`, never an `accept`.
