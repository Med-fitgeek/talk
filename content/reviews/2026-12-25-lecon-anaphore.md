# Relecture : leçon « anaphore » (2026-12-25)

## lesson.anaphore (`content/lesson/anaphore.md`)

**Verdict : accept.** Statut passé à `validated`, `validatedBy: agent`, `validatedAt: 2026-12-25`.

La liste de contrôle n'a pas de ligne « lesson » : les lignes « Tous » et « figure » sont appliquées, avec le schéma `Lesson` et le contrôle des questions.

### Références

- TLFi, https://www.cnrtl.fr/definition/anaphore : répétition d'un même mot ou groupe de mots « au début de plusieurs phrases ou propositions successives », pour un effet de symétrie ou d'insistance.
- Wiktionnaire, https://fr.wiktionary.org/wiki/anaphore : répétition d'un ou plusieurs mots au début de plusieurs phrases ou vers ; antonyme rhétorique : épiphore.
- Wikipédia, https://fr.wikipedia.org/wiki/Anaphore_(rh%C3%A9torique) : début de vers, phrases ou propositions, effet de renforcement et de rythme (source d'appoint).
- TLFi, https://www.cnrtl.fr/definition/r%C3%A9p%C3%A9tition : répétition, emploi répété d'un mot ou d'une tournure pour insister.
- Wiktionnaire, https://fr.wiktionary.org/wiki/polysynd%C3%A8te : conjonction répétée plus souvent que la grammaire ne l'exige.

### Liste de contrôle

| Point                                             | Résultat                                                                                                                                                                                   |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Schéma `Lesson`                                   | OK : champs requis présents, aucun champ inconnu, effectifs suffisants (4 exemples, 3 questions de reconnaissance, 4 thèmes, 6 sujets, 4 répliques), `answer` désigne une option existante |
| Cible `figure.anaphore`, une leçon par notion     | Contrôlé par `pnpm validate:content` (fiche cible non ouverte)                                                                                                                             |
| 1. Exact                                          | OK : `idea` conforme au TLFi et au Wiktionnaire                                                                                                                                            |
| 2. Utilisable à l'oral                            | OK                                                                                                                                                                                         |
| 3. Contextes                                      | OK : famille, amis, couple, travail (3 exemples sur 4 de vie courante)                                                                                                                     |
| 4. Naturel                                        | OK                                                                                                                                                                                         |
| 5. Ton                                            | OK : taquineries légères                                                                                                                                                                   |
| 6. Concis                                         | OK                                                                                                                                                                                         |
| 7. Fictif                                         | OK : aucune personne, entreprise ou marque réelle                                                                                                                                          |
| 8. Original                                       | OK : aucun exemple repéré comme repris des références consultées                                                                                                                           |
| Niveau et roadmap                                 | OK : niveau 1, insistance ; les étapes de production relèvent de l'ADR 0019                                                                                                                |
| « tu » pour l'apprenant                           | OK                                                                                                                                                                                         |
| Définition recoupée (2 sources)                   | OK                                                                                                                                                                                         |
| Exemples illustrant l'anaphore et non une voisine | OK : illustration et 4 exemples, reprise en tête de chaque membre                                                                                                                          |
| Citations littéraires                             | Sans objet                                                                                                                                                                                 |

### Questions

| Question      | Réponse unique                                                                                                                                                                                | Explication                                           |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| Piège         | OK : l'option 1 reprend « j'ai appelé » en tête de trois membres. Dans l'option 0, les membres commencent par « Je t'ai appelé » puis « et tu sais » : la reprise n'est pas en tête de chacun | OK : distingue la reprise libre de la reprise en tête |
| Reconnaître 1 | OK : seule l'option 0 répète un mot en tête de membres successifs par choix. Le « ni… ni » de l'option 1 est imposé par la grammaire, dans une seule proposition                              | OK                                                    |
| Reconnaître 2 | OK : seule l'option 1 correspond à l'effet d'insistance                                                                                                                                       | OK                                                    |
| Reconnaître 3 | OK : seule l'option 2 reprend « ici » en tête                                                                                                                                                 | OK                                                    |

### Remarque non bloquante (suggestion du relecteur)

Reconnaître 1, option 1 : « Il ne dit ni merci ni bonjour » est un distracteur serré, car la leçon parle de « morceaux de phrase » commençant par les mêmes mots. La réponse reste défendable. À surveiller pendant l'essai du pilote ; si l'apprenant hésite, remplacer par une phrase sans mot répété.
