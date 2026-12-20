# Agreement check: repartie-evaluate anchors, 2026-12-20

Two blind graders (grade-anchors skill, Claude Code subagents, no API call) graded the anchors the user graded, without seeing those grades. Section 5 of specs/docs/content-validation.md.

- Anchors: 15
- Criteria within 1 point of the user: 64/64 (100.0 %, needs 90 %)
- Ton or Effet 2 points off or more: 0 (needs 0)
- Escalated anchors (graders 2 points apart, counted as misses): 0
- Result: PASS

## Grades per anchor

Each cell: user / grader A / grader B / merged.

| Anchor  | pertinence    | ton           | concision     | effet         | technique     |
| ------- | ------------- | ------------- | ------------- | ------------- | ------------- |
| cal-01  | 1 / 1 / 1 / 1 | 0 / 0 / 0 / 0 | 2 / 2 / 2 / 2 | 0 / 0 / 0 / 0 | – / – / – / – |
| cal-02  | 1 / 1 / 1 / 1 | 1 / 1 / 1 / 1 | 1 / 1 / 1 / 1 | 0 / 0 / 0 / 0 | – / – / – / – |
| cal-03  | 1 / 1 / 1 / 1 | 2 / 2 / 2 / 2 | 2 / 2 / 2 / 2 | 1 / 1 / 1 / 1 | – / – / – / – |
| cal-04  | 3 / 3 / 3 / 3 | 3 / 3 / 3 / 3 | 3 / 3 / 3 / 3 | 2 / 2 / 2 / 2 | – / – / – / – |
| cal-05  | 3 / 3 / 3 / 3 | 3 / 3 / 3 / 3 | 3 / 3 / 3 / 3 | 3 / 3 / 3 / 3 | – / – / – / – |
| test-01 | 3 / 3 / 3 / 3 | 3 / 3 / 3 / 3 | 3 / 3 / 3 / 3 | 2 / 2 / 2 / 2 | 3 / 3 / 3 / 3 |
| test-02 | 1 / 1 / 1 / 1 | 1 / 1 / 1 / 1 | 2 / 2 / 2 / 2 | 1 / 0 / 0 / 0 | 0 / 0 / 0 / 0 |
| test-03 | 2 / 2 / 1 / 1 | 1 / 1 / 0 / 0 | 2 / 2 / 2 / 2 | 1 / 0 / 0 / 0 | 1 / 1 / 1 / 1 |
| test-04 | 3 / 3 / 3 / 3 | 2 / 3 / 3 / 3 | 2 / 2 / 2 / 2 | 2 / 2 / 2 / 2 | – / – / – / – |
| test-05 | 1 / 1 / 1 / 1 | 1 / 1 / 1 / 1 | 2 / 2 / 2 / 2 | 0 / 0 / 0 / 0 | – / – / – / – |
| test-06 | 1 / 1 / 1 / 1 | 1 / 1 / 1 / 1 | 0 / 0 / 0 / 0 | 0 / 0 / 0 / 0 | – / – / – / – |
| test-07 | 3 / 3 / 3 / 3 | 2 / 2 / 2 / 2 | 3 / 3 / 3 / 3 | 3 / 3 / 2 / 2 | – / – / – / – |
| test-08 | 3 / 3 / 3 / 3 | 3 / 3 / 3 / 3 | 2 / 3 / 3 / 3 | 2 / 2 / 2 / 2 | – / – / – / – |
| test-09 | 3 / 3 / 3 / 3 | 3 / 3 / 3 / 3 | 3 / 3 / 3 / 3 | 3 / 2 / 2 / 2 | 3 / 3 / 3 / 3 |
| test-10 | 1 / 1 / 1 / 1 | 0 / 0 / 0 / 0 | 2 / 2 / 2 / 2 | 0 / 0 / 0 / 0 | – / – / – / – |

## 2 points off or more

None.

## Escalated

None.

## Justifications where the merged grade differs from the user's

- test-02 effet (user 1): A 0, « Opposer son temps de travail à un jugement de qualité paraît défensif et affaiblit la position. » ; B 0, « Invoquer le temps passé plutôt que la qualité expose l'apprenant et affaiblit sa position. »
- test-03 pertinence (user 2): A 2, « La réponse vise bien la généralisation du client, qui est l'enjeu de l'objection. » ; B 1, « Elle reprend la remarque mais ne traite pas l'enjeu, la mauvaise expérience passée du client. »
- test-03 ton (user 1): A 1, « La reformulation caricaturale prend un ton ironique inadapté face à un client échaudé lors d'un premier rendez-vous. » ; B 0, « La reformulation caricaturale est sarcastique et contre-productive face à un client lors d'un premier rendez-vous. »
- test-03 effet (user 1): A 0, « Le client risque de se sentir moqué, ce qui affaiblit la relation et la position du vendeur. » ; B 0, « Le client risque de se sentir moqué, ce qui affaiblit la position de l'apprenant. »
- test-04 ton (user 2): A 3, « Ferme et courtois, sans se braquer sur le prix. » ; B 3, « Ferme et courtois, sans dénigrer le concurrent. »
- test-07 effet (user 3): A 3, « Renvoyer la question de qui portera le sujet retourne la situation en faveur de l'apprenant. » ; B 2, « Elle renforce la légitimité de l'apprenant à porter le sujet. »
- test-08 concision (user 2): A 3, « Deux phrases où chaque élément porte. » ; B 3, « Deux phrases précises où chaque élément compte. »
- test-09 effet (user 3): A 2, « La contre-proposition protège le prix et garde la signature, ce qui renforce la position du vendeur. » ; B 2, « Elle tient le prix tout en gardant la vente, ce qui renforce la position de l'apprenant. »

## Verification of the graders' inputs

Checked in both subagents' transcripts: each read only `specs/docs/rubrics/repartie.md` and the blind input file (anchors without grades, written outside the repository), then wrote its grade file. Neither opened `anchors.ts`, `prompt.ts`, a report or anything under `packages/`. Grader A made 7 tool calls, grader B 6, all accounted for above.

The 5 calibration anchors are graded exactly as the user graded them by both graders. They were chosen to show each level of Ton and Effet plainly (rubric, "Exemples d'ancrage"), which makes them the easiest to agree on; the test anchors carry the 8 one-point differences. From now on the grade-anchors skill pastes the input into the subagent's prompt and forbids opening any repository file.
