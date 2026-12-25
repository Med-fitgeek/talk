# Relecture : six leçons de figures du niveau 1, vague 2

Date : 2026-12-25. Relecteur : agent (skill `review-content`), sans accès au raisonnement du rédacteur.

| Élément                   | Verdict | Défaut principal                                                       |
| ------------------------- | ------- | ---------------------------------------------------------------------- |
| `lesson.accumulation`     | fix     | longueur de la bonne réponse                                           |
| `lesson.allegorie`        | fix     | bonne réponse devinable (longueur, majuscule)                          |
| `lesson.comparaison`      | fix     | longueur, deux phrases peu naturelles                                  |
| `lesson.gradation`        | fix     | distracteurs non plausibles                                            |
| `lesson.personnification` | fix     | quasi-doublon d'un extrait de test, réponses devinables                |
| `lesson.repetition`       | fix     | quasi-doublon d'un extrait de test, réponses défendables ou devinables |

Les six restent en `draft`, aucun fichier d'élément n'a été modifié. Aucun appel à une API payante.

Lectures : les six leçons, les six fiches `content/figure/`, les `content/excerpt/` (quasi-doublons), et deux à trois rapports de leçons précédents pour appliquer les mêmes critères.

## Références

- Accumulation : https://www.cnrtl.fr/definition/accumulation, https://fr.wiktionary.org/wiki/accumulation (énumération d'un grand nombre de détails d'une même catégorie, effet de profusion)
- Allégorie : https://www.cnrtl.fr/definition/all%C3%A9gorie, https://fr.wiktionary.org/wiki/all%C3%A9gorie (fiction organisée, abstraction rendue par du concret)
- Comparaison : https://www.cnrtl.fr/definition/comparaison, https://fr.wiktionary.org/wiki/comparaison (rapprochement de deux termes par analogie)
- Gradation : https://www.cnrtl.fr/definition/gradation, https://fr.wiktionary.org/wiki/gradation (termes en ordre croissant ou décroissant)
- Personnification : https://www.cnrtl.fr/definition/personnification, https://fr.wiktionary.org/wiki/personnification (faire d'un inanimé ou d'une abstraction un personnage)
- Répétition : https://www.cnrtl.fr/definition/r%C3%A9p%C3%A9tition, https://fr.wiktionary.org/wiki/r%C3%A9p%C3%A9tition (répéter les mêmes mots ou le même tour)

## Résultats communs

| Point                                        | Résultat                                  |
| -------------------------------------------- | ----------------------------------------- |
| Schéma `Lesson` (figure)                     | OK (`pnpm validate:content`)              |
| Exact (idée, explications)                   | OK, conforme aux fiches et aux références |
| Contextes, concision, fictif, original       | OK                                        |
| Niveau 1 (analogie, insistance)              | OK                                        |
| Tutoiement, pas de guillemets doublés        | OK                                        |
| `replies` traitables avec la figure          | OK                                        |
| Index `answer` conforme à l'explication      | OK                                        |
| Réponse non devinable (ton, forme, longueur) | Échec dans les six                        |

Les index `options[n]` commencent à 0. Les corrections ci-dessous gardent les `answer` et les explications, sauf mention contraire.

## `lesson.accumulation` : fix

- `recognize[0]` : la bonne réponse fait 60 signes, les autres 47 et 50. Remplacer `options[2]` par `"Un carton, puis dix, puis toute une montagne de cartons dans l'entrée."`

Suggestion non bloquante : `recognize[2].options[1]` (« des tomates, encore des tomates. » après « des tomates ») est peu plausible ; `"et encore plus de tomates que prévu."` tenterait davantage.

## `lesson.allegorie` : fix

1. `trap` : la bonne réponse est presque deux fois plus longue et seule à porter une majuscule. `options[0]` : `"Ma jalousie guette à la fenêtre, fouille les poches et invente des histoires la nuit."` `options[1]` : `"Depuis que tu as reparlé de cette colocataire, ma jalousie fait vraiment la tête."`
2. `recognize[0]` : bonne réponse la plus longue, seule avec « Madame ». `options[1]` : `"Ma flemme refuse catégoriquement d'entendre parler de mes baskets ce soir."` `options[2]` : `"La flemme m'ouvre la porte, range mes baskets et me tend la télécommande."`
3. `recognize[1]` : « La mémoire » ne tente pas. `options[0]` : `"La manie de tout noter"`.
4. `recognize[2]` : seule la bonne réponse commence par « il », et elle est la plus longue. `options[0]` : `"il faut bien dire que je dors vraiment très mal ces temps-ci."` `options[1]` : `"il est comme un réveil qui sonnerait beaucoup trop tôt."`

Suggestions non bloquantes : `illustration.to` dit « chez toi » et la phrase « chez moi » ; « La procrastination » (`applyTopics[0]`) permet de recopier l'exemple de la fiche.

## `lesson.comparaison` : fix

1. `recognize[0].options[1]` : « précis pareil à » ne se dit pas (charte 2 et 4). Remplacer par `"Côté horaires, mon voisin est pareil à une horloge de gare."`
2. `examples[3].text` : « tel un escargot un jour de grève » n'est pas une phrase qu'on dirait, et l'image ne se comprend pas. Remplacer par `"La file avance aussi vite qu'un escargot fatigué."`
3. `recognize[1]` : bonne réponse de 55 signes contre 23 et 36. `options[1]` : `"À adoucir une critique des habitudes de quelqu'un."` `options[2]` : `"À donner une impression de quantité en énumérant les objets."`
4. `recognize[2]` : bonne réponse la plus longue. `options[0]` : `"c'est un supplice qui dure depuis ce matin."` `options[1]` : `"ça m'a fait vieillir d'au moins dix ans."`

## `lesson.gradation` : fix

- `recognize[2]` : « et il est bleu » est absurde et « un peu en retard » se rejette d'emblée ; la bonne réponse est aussi la plus longue et ajoute peu à « très en retard ». `options` : `"en retard d'un siècle au moins."`, `"et il manque deux signatures."`, `"en retard, je dis bien en retard."` (`answer: 0`).

Suggestion non bloquante : « La faim avant le dîner » permet de recopier l'exemple de la fiche.

## `lesson.personnification` : fix

1. `illustration.sentence` : « Mon réveil a décidé de faire la grasse matinée » reprend le moule de l'extrait `test-1-personnification` (« L'imprimante a décidé de prendre sa journée. »). Remplacer par `"Mon réveil fait la grasse matinée avec moi."`
2. `trap` : la bonne réponse est plus longue et seule à plaisanter. `options[1]` : `"Ma voiture refuse d'avancer sans café."`
3. `recognize[0]` : bonne réponse de 49 signes contre 39 et 37. `options[1]` : `"Le vent est comme une personne pressée devant la porte."` `options[2]` : `"Le vent souffle très fort contre la porte depuis ce matin."`
4. `recognize[1]` : « juge » donne la réponse, les distracteurs sont lointains. `options` : `"La capacité de mesurer"`, `"La capacité de juger"`, `"La capacité de se taire"` (`answer: 1`). `explanation` : `"La balance mesure et reste muette comme tout objet. Juger, c'est avoir une opinion : elle devient un témoin un peu sévère."`

Suggestion non bloquante : « La balance [...] me juge en silence » est proche de l'image de `test-3-personnification` (« Ce dossier me regarde d'un air de reproche »).

## `lesson.repetition` : fix

1. `trap.options[0]` : « Demain tu appelles, demain tu écris, demain tu passes. » quasi-doublon de `test-2-anaphore` (« Demain les cartons, demain la peinture, demain les meubles. »). `options` : `"Jeudi tu appelles, jeudi tu écris, jeudi tu passes."`, `"Tu appelles jeudi, et tu passes aussi jeudi, hein, jeudi."`
2. `recognize[0]` : « J'ai dit non, j'ai refusé, j'ai décliné » répète « j'ai » trois fois, et le troisième choix répète « ni » : deux autres réponses se défendent. `options[0]` : `"Non, merci, sans façon, je préfère vraiment m'abstenir."` `options[2]` : `"Non, certainement pas, et encore moins avant l'été prochain."`
3. `recognize[1]` : le mot à trouver est le plus fréquent, « Falloir » n'est pas plausible. Garder `quote`. `question` : `"Que fait la reprise de « temps » ici ?"` `options` : `"Elle fait monter la demande d'un cran à chaque reprise."`, `"Elle fixe dans la tête le seul besoin qui compte."`, `"Elle ajoute à chaque reprise un besoin différent."` (`answer: 1`). `explanation` : `"Le mot ne change pas et ne monte pas : il revient pour qu'on le retienne."`
4. `recognize[2]` : le ton désigne la bonne réponse. `question` : `"Tu veux que ton collègue retienne la date. Que lui dis-tu ?"` `options` : `"Le devis, le devis, il faut vraiment que le devis parte vendredi."`, `"Le devis part vendredi, vendredi sans faute, pas lundi, vendredi."`, `"Il faut qu'il parte, il faut le relire, et qu'il parte vendredi."` (`answer: 1`). `explanation` : `"La répétition fait retenir le mot redit : ici, ce doit être la date. Les autres phrases redisent autre chose."`
