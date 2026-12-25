# Relecture, tour 2 : quatre leçons de techniques du niveau 1 (T12.2)

Date : 2026-12-25. Relecteur : agent (skill `review-content`). Premier rapport : `content/reviews/2026-12-25-lecons-niveau-1.md`. Aucun appel à l'API.

| Élément                         | Verdict |
| ------------------------------- | ------- |
| `lesson.demander-une-precision` | accept  |
| `lesson.retourner-la-question`  | accept  |
| `lesson.conceder-puis-contrer`  | accept  |
| `lesson.silence-assume`         | accept  |

Statut passé à `validated` (`validatedBy: agent`, `validatedAt: 2026-12-25`).

Lectures : les quatre éléments en entier, le premier rapport, `specs/docs/content-validation.md`, le schéma `Lesson`, la ligne du niveau 1 de `specs/docs/modules/01-repartie.md`. La conformité aux fiches `content/technique/` reprend le tour 1 (seule la ligne sur le silence de `technique.silence-assume` a été consultée).

## Vérification des corrections

| Élément                | Correction                                                                          | Appliquée | Nouveau défaut                                                 |
| ---------------------- | ----------------------------------------------------------------------------------- | --------- | -------------------------------------------------------------- |
| demander-une-precision | `recognize[0].options[2]`                                                           | Oui       | Aucun. Deux options sur trois sont des questions.              |
| demander-une-precision | `recognize[1].quote` : « Tu penses à quel jour ? »                                  | Oui       | Aucun. Question ouverte, l'explication reste juste.            |
| demander-une-precision | `recognize[2].options[1]` : « Tu penses à quelle histoire ? »                       | Oui       | Aucun.                                                         |
| retourner-la-question  | `recognize[0]` : option et explication                                              | Oui       | Aucun. `answer: 1` juste.                                      |
| retourner-la-question  | Suggestions (« avec nous », client en boutique d'occasion, deux répliques changées) | Oui       | Aucun.                                                         |
| conceder-puis-contrer  | `recognize[1].quote` : « je le redescends dès qu'elle est sèche »                   | Oui       | Aucun. La réplique se comprend : le vélo retournera à la cave. |
| conceder-puis-contrer  | Suggestions (« à midi », « de ce qui est vrai »)                                    | Oui       | Aucun.                                                         |
| silence-assume         | `recognize[0]` : option et explication                                              | Oui       | Aucun. `answer: 0` juste.                                      |
| silence-assume         | Suggestion : `applyLines[0]` remplacée (location)                                   | Oui       | Aucun. Pique réaliste, sans sujet intime.                      |

## Liste de contrôle (fichiers finaux)

| Contrôle                                                   | demander | retourner | concéder | silence |
| ---------------------------------------------------------- | -------- | --------- | -------- | ------- |
| Schéma `Lesson` (technique)                                | OK       | OK        | OK       | OK      |
| Charte 1 (exact) et 2 (oral)                               | OK       | OK        | OK       | OK      |
| Charte 3 (contextes), 6 (concis), 7 (fictif), 8 (original) | OK       | OK        | OK       | OK      |
| Charte 4 (naturel), 5 (ton)                                | OK       | OK        | OK       | OK      |
| Niveau 1, registre, « tu »                                 | OK       | OK        | OK       | OK      |
| Technique appliquée, piège, index `answer`                 | OK       | OK        | OK       | OK      |
| Réponse possible en moins de 20 s                          | OK       | OK        | OK       | OK      |

## Références de sens

- Précisions, renseignement complémentaire : https://www.cnrtl.fr/definition/pr%C3%A9cision
- Retourner au sens de renvoyer : https://fr.wiktionary.org/wiki/retourner
- Concéder, admettre un point dans une discussion : https://www.cnrtl.fr/definition/conc%C3%A9der
- Redescendre, remettre plus bas : https://fr.wiktionary.org/wiki/redescendre
- Silence, fait de se taire : https://fr.wiktionary.org/wiki/silence

## Question toujours ouverte pour l'utilisateur (hors élément)

La question du tour 1 sur la pause à la voix n'est pas réglée par la leçon. `technique.silence-assume` indique qu'une pause de deux à trois secondes suivie d'une réponse nette compte comme rapide, mais une pause dite à la voix n'apparaît pas dans la transcription. Le risque qu'une bonne application soit notée « technique absente » reste à vérifier (non testé). La leçon ne donne la consigne « (pause) » que pour l'écrit.
