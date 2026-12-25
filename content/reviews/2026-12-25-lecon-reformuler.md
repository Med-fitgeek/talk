# Relecture : leçon « reformuler » (2026-12-25)

## lesson.reformuler (`content/lesson/reformuler.md`)

**Verdict : `fix`.** Le statut reste `draft`.

La liste de contrôle n'a pas de ligne « lesson » : les lignes « Tous » et « technique » sont appliquées, avec le schéma `Lesson` et le contrôle des questions.

### Références

- TLFi, https://www.cnrtl.fr/definition/reformuler : formuler de nouveau, autrement.
- Wiktionnaire, https://fr.wiktionary.org/wiki/reformuler : redire un propos sous une autre forme.
- Wikipédia, https://fr.wikipedia.org/wiki/Reformulation (source d'appoint) : redire ce que l'autre a dit, y compris le sentiment contenu dans ses paroles (Rogers), souvent sous forme de question à confirmer.

### Liste de contrôle

| Point                                             | Résultat                                                                                                                  |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Schéma `Lesson` (technique)                       | OK : 5 exemples, 3 questions de reconnaissance, 4 `applyLines`, 6 `situations`, 4 `challengeLines`, aucun champ de figure |
| 1. Exact                                          | OK : `idea` et `trap` conformes aux références et à la fiche                                                              |
| 2. Utilisable à l'oral                            | OK                                                                                                                        |
| 3. Contextes                                      | OK : famille, amis, couple, voisins, magasin, travail                                                                     |
| 4. Naturel                                        | **Échec** (défaut 1)                                                                                                      |
| 5. Ton                                            | OK                                                                                                                        |
| 6. Concis                                         | OK                                                                                                                        |
| 7. Fictif                                         | OK                                                                                                                        |
| 8. Original                                       | OK : aucune reprise constatée                                                                                             |
| Niveau et roadmap                                 | OK : niveau 1                                                                                                             |
| « tu » pour l'apprenant                           | OK                                                                                                                        |
| Exemples appliquant la technique et elle seule    | OK : illustration et 5 exemples redisent le fond, sans concéder, contrer ni demander des faits                            |
| Mauvaises options clairement fausses              | OK                                                                                                                        |
| Une seule bonne réponse par question              | OK                                                                                                                        |
| Index `answer` conforme à l'explication           | OK (2, 1, 0, 2)                                                                                                           |
| Réponse non devinable (position, longueur, forme) | **Échec** (défaut 2)                                                                                                      |
| Répliques des étapes 3 à 5 : réponse possible     | OK : les 14 répliques peuvent être reformulées en moins de 20 secondes                                                    |
| Registre des répliques                            | OK                                                                                                                        |

### Corrections attendues

1. **`examples[4].text`, « vous » face à « Ton fichier ».** L'interlocuteur tutoie, et la réponse passe à « Vous » : on lit un changement de forme d'adresse, sauf à deviner un pluriel. Remplacer par :
   `"« Ton fichier, personne n'y comprend rien. » Toi : « Vous êtes plusieurs à vous y perdre, c'est ça ? »"`

2. **`recognize[1].options`, réponse trouvée sans lire l'échange.** Dans une leçon sur la reformulation, seule la bonne option contient « reformule », et les deux autres sont très éloignées. Remplacer les trois options (`answer: 0` et l'explication ne changent pas) par :
   - `"Elle redit à sa manière ce que ta sœur attend."`
   - `"Elle lui demande de citer des exemples."`
   - `"Elle reconnaît un tort, puis avance un argument."`

### Remarques non bloquantes (suggestions du relecteur)

- `examples[3]` : « le soir » ne figure pas dans la réplique du voisin. La fiche admet ce genre de précision ; « Le bruit vous dérange, c'est bien ça ? » serait plus fidèle.
- Dans `trap` et `recognize[2]`, seule la bonne option finit par « c'est ça ? », et dans les trois questions à répliques elle est la plus longue ou presque (sauf `trap`). À surveiller à l'essai.
