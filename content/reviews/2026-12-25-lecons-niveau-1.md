# Relecture : quatre leçons de techniques du niveau 1 (T12.2)

Date : 2026-12-25. Relecteur : agent (skill `review-content`), sans accès au raisonnement du rédacteur.

| Élément                         | Verdict |
| ------------------------------- | ------- |
| `lesson.demander-une-precision` | fix     |
| `lesson.retourner-la-question`  | fix     |
| `lesson.conceder-puis-contrer`  | fix     |
| `lesson.silence-assume`         | fix     |

Les quatre restent en `draft`, aucun fichier d'élément n'a été modifié. Aucun appel à l'API.

Lectures en plus des éléments : les fiches `content/technique/` des quatre notions (et le début de `reformuler`), les leçons déjà validées et la relecture de `lesson.reformuler`, pour appliquer les mêmes critères. Le skill demande de ne pas ouvrir d'autres éléments du corpus : à noter pour juger de l'indépendance.

## Résultats communs

| Point                                                                    | Résultat                                                                                                                           |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| Schéma `Lesson` (technique)                                              | OK : 5 exemples, 1 piège, 3 questions de reconnaissance, 4 `applyLines`, 6 `situations`, 4 `challengeLines`, aucun champ de figure |
| Charte 3 (contextes), 6 (concis), 7 (fictif), 8 (original)               | OK                                                                                                                                 |
| Niveau 1 et roadmap, registre libre par niveau (ADR 0019)                | OK                                                                                                                                 |
| « tu » pour l'apprenant                                                  | OK                                                                                                                                 |
| Index `answer` conforme à l'explication                                  | OK                                                                                                                                 |
| Répliques des étapes 3 à 5 : réponse possible en moins de 20 s, registre | OK                                                                                                                                 |

## `lesson.demander-une-precision` : fix

Référence de sens : « précisions », renseignements complémentaires, https://www.cnrtl.fr/definition/pr%C3%A9cision

Exact : idée, illustration, exemples et piège conformes à la fiche. Naturel et ton : OK. **Échec** : technique appliquée dans les questions de reconnaissance, et réponse non devinable.

1. `recognize[2]` : la bonne réponse, « Qu'est-ce qui t'a donné cette impression ? », revient à « Pourquoi tu dis ça ? », que le piège de la même leçon et la fiche rejettent parce qu'il pousse l'autre à se justifier. Remplacer `options[1]` par « « Tu penses à quelle histoire ? » ».
2. `recognize[1]` : « Il y a un jour où je t'ai fait faux bond ? » est une question fermée, qui peut s'entendre comme un démenti (« cite-m'en un seul »). La fiche demande une question ouverte (quoi, quand, lequel). Remplacer dans `quote` par « Tu penses à quel jour ? ».
3. `recognize[0]` : seule la bonne option est une question, on la trouve sans lire. Remplacer `options[2]` par « « Et toi, tu t'es vu ? » » (`answer: 0` et l'explication inchangés).

## `lesson.retourner-la-question` : fix

Référence de sens : « retourner » au sens de renvoyer, https://fr.wiktionary.org/wiki/retourner

Exact, naturel, ton : OK. Piège et `recognize[1]`, `recognize[2]` : une seule bonne réponse. **Échec** : réponse non devinable.

1. `recognize[0]` : seule la bonne option pose une question, ce qui suffit à la trouver. Remplacer `options[2]` par « « Et toi, tu sais cuisiner, peut-être ? » » (`answer: 1` inchangé). L'explication devient : « Tu ne te vantes pas et tu ne renvoies pas de pique : l'autre précise son attente, puis tu réponds. »

Suggestions non bloquantes : la situation « Un acheteur, à ta brocante » est rangée sous « Dans un magasin » ; « Qu'est-ce qui te manque, entre nous ? » peut s'entendre « soit dit entre nous » (« avec nous » lève le doute) ; `applyLines[3]` et `challengeLines[3]` sont très proches de deux exemples de la fiche, dont la réponse peut être recopiée.

## `lesson.conceder-puis-contrer` : fix

Référence de sens : « concéder », céder sur un point en admettant l'argument de l'autre, https://www.cnrtl.fr/definition/conc%C3%A9der

Exact, ton, piège, réponses non devinables : OK. **Échec** : naturel (charte 4).

1. `recognize[1].quote` : « La cave est inondée, je le remonte dès lundi » ne se comprend pas. Le vélo encombre l'entrée faute de cave, et « remonter » veut dire reporter en haut ce qui en a été descendu (https://fr.wiktionary.org/wiki/remonter). Remplacer la réponse par « « Il prend de la place, c'est vrai. La cave est inondée, je le redescends dès qu'elle est sèche. » ».

Suggestions non bloquantes : « on peut venir là » (piège) serait plus clair en « on peut venir à midi » ; « L'autre n'a plus à te convaincre du vrai » (idée) en « de ce qui est vrai ».

## `lesson.silence-assume` : fix

Référence de sens : « silence », fait de se taire, https://fr.wiktionary.org/wiki/silence

Exact (deux à trois secondes, puis une réponse claire), naturel, ton : OK. **Échec** : réponse non devinable.

1. `recognize[0]` : seule la bonne option contient « (pause) ». Remplacer `options[2]` par « « (pause) Euh, enfin, je ne sais pas, peut-être... » » (`answer: 0` inchangé). L'explication devient : « La pause évite la réplique à chaud, et la réponse qui suit est claire. Une pause suivie d'hésitations ne suffit pas. »

Suggestion non bloquante : « Toujours pas d'enfants ? » (`applyLines[0]`) touche un sujet qui peut être douloureux. La pique est réaliste ; à garder ou non selon l'utilisateur.

### Question pour l'utilisateur (hors correction de la leçon)

La réponse se fait à la voix par défaut (`ProductionField`), et les étapes 3 et 4 n'ont pas de chrono. Une pause dite à la voix n'apparaît ni dans la transcription ni dans les mesures envoyées à Claude, et `rapidite.ts` indique que le silence volontaire n'est pas encore mesurable. Un apprenant qui applique bien la technique à la voix risque donc d'être noté « technique absente » et de ne jamais l'acquérir (déduit du code, non testé). La leçon ne donne la consigne « (pause) » que pour l'écrit. Faut-il imposer l'écrit pour cette technique, faire mesurer la pause, ou changer le prompt d'évaluation ?

## Hors périmètre

`content/schemas.md` (talk-specs) décrit encore `Lesson` avec `applyTopics`, `freeTopics` et `replies` obligatoires, sans `applyLines`, `situations` ni `challengeLines`, présents dans `packages/shared/src/content.ts`.
