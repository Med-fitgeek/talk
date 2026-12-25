# Relecture, tour 2 : six leçons de figures du niveau 1, vague 2

Date : 2026-12-25. Relecteur : agent (skill `review-content`). Premier rapport : `content/reviews/2026-12-25-lecons-figures-vague-2.md`. Aucun appel à une API payante.

| Élément                   | Verdict |
| ------------------------- | ------- |
| `lesson.accumulation`     | accept  |
| `lesson.allegorie`        | accept  |
| `lesson.comparaison`      | accept  |
| `lesson.gradation`        | accept  |
| `lesson.personnification` | accept  |
| `lesson.repetition`       | accept  |

Statut passé à `validated` (`validatedBy: agent`, `validatedAt: 2026-12-25`).

## Vérification des corrections

| Élément          | Corrections demandées                                           | Appliquées | Nouveau défaut                                                                                      |
| ---------------- | --------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------- |
| accumulation     | `recognize[0].options[2]`, suggestion `recognize[2].options[1]` | Oui        | Aucun                                                                                               |
| allegorie        | `trap`, `recognize[0]`, `[1]`, `[2]`                            | Oui        | Aucun. Les trois options sont de longueur comparable.                                               |
| comparaison      | `recognize[0..2]`, `examples[3]`                                | Oui        | Aucun. « pareil à » au sens de « semblable à » est attesté.                                         |
| gradation        | `recognize[2]`                                                  | Oui        | Aucun. Seule la première suite monte.                                                               |
| personnification | `illustration.sentence`, `trap`, `recognize[0]`, `[1]`          | Oui        | Aucun. Plus de quasi-doublon avec `test-1-personnification`.                                        |
| repetition       | `trap`, `recognize[0..2]`                                       | Oui        | Aucun. Plus de quasi-doublon avec `test-2-anaphore` ; une seule réponse répète dans `recognize[0]`. |

## Liste de contrôle (fichiers finaux, les six)

Schéma, exactitude, oral, contextes, naturel, ton, concision, fictif, original, niveau 1, tutoiement, pas de guillemets doublés, index `answer` et explications, réponse non devinable sur le fond, une seule réponse défendable : OK.

Remarques non bloquantes :

- `lesson.personnification`, `recognize[0].options[1]` : une comparaison à une personne pourrait se discuter. La définition (faire d'un inanimé un personnage) et l'explication la distinguent.
- `lesson.repetition`, `recognize[2]` : seules options de la leçon entre guillemets (pas de doublement à l'écran).
- `lesson.allegorie` : « chez toi » dans `illustration.to`, « chez moi » dans la phrase.

## Références de sens

- https://www.cnrtl.fr/definition/pareil
- https://fr.wiktionary.org/wiki/personnification
- Autres notions : références du tour 1.
