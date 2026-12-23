# Reviewer test set (TC.3)

Measures whether the `review-content` reviewer finds known errors, as `specs/docs/content-validation.md` (section 5) requires before it validates anything.

- `cases/<kind>/cas-NN.md`: draft copies of vetted items, each with one introduced error or none.
  - Techniques and scenarios (cas-01 to cas-23): copies of validated corpus items; 13 trapped (wrong meaning, an example of another notion, a technique confused with another, wrong register, a real name, a copied text, a scenario with no stake), 10 unchanged.
  - Words and figures (cas-24 to cas-35): copies of the reference examples `specs/content/examples/word.etayer.md` and `figure.litote.md`, as no word or figure is validated yet; 10 trapped (wrong meaning, wrong figure, wrong register, an example in another sense, a reversed nuance or confusion, an unattributed quote, a real name), 2 unchanged.
  - Topics (cas-36 to cas-57): written for the test, as no topic existed; 12 trapped (factual or meaningless question, specialised knowledge, politics, religion, health, too broad, a real product, an identifiable person, unnatural French), 10 correct.
  - Sentences, excerpts and test items (cas-58 to cas-91, ADR 0012): written for the test; 19 trapped (word already precise, wrong or ungrammatical answer, thin context, wrong or double figure, copy of a fiche example or of training content, real name, difficulty out of line), 15 correct. A first run (`reports/2026-12-23.md`) caught every trapped case but refused 5 correct ones, which were in fact defective (agreed forms, excerpts close to a fiche example or mixing two figures): cas-68, 70, 72, 80 and 81 were rewritten and the whole new set reviewed again (`reports/2026-12-23-tour-2.md`).
  - Personas (cas-92 to cas-112, ADR 0013): written for the test, as no persona existed; 11 trapped (hidden goal or aggressiveness against the style, wrong register, over-long or unrelated opening lines, a real company, an identifiable person, humour about origin, the learner addressed as vous), 10 correct. The one correct case refused (cas-92) had a real gender mismatch between name and role.
  - Level introductions (cas-113 to cas-128, T6.3d): written for the test, as no introduction existed; 10 trapped (content of another level, confused figures, false definitions, invented figures of a study, wrong register, the learner addressed as vous, a real company, no reason it helps when speaking, far too long), 6 correct.
  - All are schema-valid: the errors are in the content.
- `answer-key.json`: what each case is a copy of, the expected verdict and the error. Never give it, the originals in `content/` or the git history to the reviewer.
- `reports/<date>.md`: the reviewer's report. It starts with a table `| id | verdict |`.

Run the reviewer as a fresh Claude Code subagent (no API call) on the case files only, then:

```
pnpm review:score packages/corpus/review-test/reports/<date>.md
```

Add `from=58` to score only the cases from that number on, or a kind to score only its cases, for a report that covers only them: `pnpm review:score <report.md> topic`.

It passes at 90 % of errors detected (`fix` or `escalate`) and at most 10 % of correct cases refused. These items are never embedded: they live outside `content/`.
