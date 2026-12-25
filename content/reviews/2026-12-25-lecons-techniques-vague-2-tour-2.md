# Relecture, second tour : trois leçons de techniques, vague 2

Date : 2026-12-25. Relecteur : agent (skill `review-content`), sans accès au raisonnement du rédacteur. Aucun appel à une API payante.

| Élément                               | Verdict |
| ------------------------------------- | ------- |
| `lesson.disque-raye`                  | accept  |
| `lesson.nommer-le-procede`            | accept  |
| `lesson.prendre-au-pied-de-la-lettre` | accept  |

Les trois passent à `validated` (`validatedBy: agent`, `validatedAt: 2026-12-25`). Toutes les corrections du premier tour sont appliquées telles que demandées. Aucun nouveau défaut.

## Vérification des corrections

| Élément | Correction                            | Contrôle                                                                                           |
| ------- | ------------------------------------- | -------------------------------------------------------------------------------------------------- |
| disque  | `recognize[1].options`                | Trois options de longueur égale, une seule juste.                                                  |
| disque  | `recognize[2].options`                | La longueur et le ton ne désignent plus la réponse.                                                |
| nommer  | `idea`, `trap.options[0]`             | La règle « sans viser la personne » est dite, l'option qui juge l'intention n'est plus défendable. |
| nommer  | `recognize[0]`                        | Les options 2 et 3 ne diffèrent que par le fait de nommer la question.                             |
| nommer  | `examples[4].text`                    | Se comprend et se dit à l'oral ; vise la phrase.                                                   |
| pied    | `examples[1]`, le ruban               | Passe à l'oral. C'est la chute la plus faible du lot.                                              |
| pied    | `examples[4]`, la reine des fourmis   | Passe bien ; l'expression est prise au sens « envie de bouger », qui convient au magasin.          |
| pied    | `recognize[0]`, le bonnet sur mesure  | Passe bien ; l'exagération sur les rendez-vous reste un distracteur proche.                        |
| pied    | `recognize[1]`, `recognize[2]`        | Distracteurs plausibles, une seule réponse défendable.                                             |
| pied    | `challengeLines[3]`, moulin à paroles | L'image se prête à une réponse au sens propre.                                                     |

La liste de contrôle du premier tour est désormais sans échec pour les trois éléments.

## Références de sens

- https://fr.wiktionary.org/wiki/au_pied_de_la_lettre
- https://fr.wiktionary.org/wiki/avoir_un_poil_dans_la_main
- https://fr.wiktionary.org/wiki/avoir_la_grosse_t%C3%AAte
- https://fr.wiktionary.org/wiki/avoir_des_fourmis_dans_les_jambes
- https://fr.wiktionary.org/wiki/moulin_%C3%A0_paroles

## Suggestions non bloquantes

- `prendre-au-pied-de-la-lettre`, `examples[1].text`, si la chute paraît faible : `"« Tu as vraiment un poil dans la main ! » Toi : « Oui, et le matin il me faut un quart d'heure pour le coiffer. »"`
- `nommer-le-procede`, `recognize[2].options[2]`, un peu plus longue que les autres : `"Quand l'autre s'inquiète et le dit mal."`
