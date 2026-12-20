# Anchor test reports

`pnpm test:prompts` writes one summary per prompt version here (`repartie-evaluate@<N>.md`): date, route, model, mean gap per criterion and grades out of tolerance. Commit it with the change that ran the test. A later run of the same version overwrites it.

No report exists for `repartie-evaluate@1` and `@2`: their runs predate this folder. The commit messages of T1.4 record their results.
