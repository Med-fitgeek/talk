# Reviewer test set (TC.3)

Measures whether the `review-content` reviewer finds known errors, as `specs/docs/content-validation.md` (section 5) requires before it validates anything.

- `cases/<kind>/cas-NN.md`: draft copies of validated items. 13 carry one introduced error (wrong meaning, an example of another notion, a technique confused with another, wrong register, a real name, a copied text, a scenario with no stake); 10 are unchanged. All are schema-valid: the errors are in the content.
- `answer-key.json`: what each case is a copy of, the expected verdict and the error. Never give it, the originals in `content/` or the git history to the reviewer.
- `reports/<date>.md`: the reviewer's report. It starts with a table `| id | verdict |`.

Run the reviewer as a fresh Claude Code subagent (no API call) on the case files only, then:

```
pnpm review:score packages/corpus/review-test/reports/<date>.md
```

It passes at 90 % of errors detected (`fix` or `escalate`) and at most 10 % of correct cases refused. These items are never embedded: they live outside `content/`.
