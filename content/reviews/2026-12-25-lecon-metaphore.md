# Relecture : leçon sur la métaphore (2026-12-25)

Élément : `content/lesson/metaphore.md` (`lesson.metaphore`, version 1).

**Verdict : fix.** Une correction, dans `trap.explanation`. Le statut reste `draft`.

La liste de contrôle n'a pas de ligne `lesson` : la ligne « Tous » est appliquée, la ligne `figure` à chaque point de théorie, et chaque question est vérifiée (une seule réponse défendable, explication vraie).

## Correction attendue

`trap.explanation`

- Actuel : « Avec « comme », c'est une comparaison. Sans mot de comparaison, c'est une métaphore. »
- Attendu : « Avec « comme », c'est une comparaison. Ici, le voisin est directement appelé « renard » : c'est une métaphore. »

Motif : la deuxième phrase se lit comme une règle générale, qui est fausse. La métaphore suppose une analogie, et l'absence de mot de comparaison ne suffit pas. La leçon le montre elle-même : dans `recognize[1]`, « J'ai attendu mille ans à la boulangerie. » n'a aucun mot de comparaison et c'est une hyperbole. Charte, critère 1 (aucune approximation sur la théorie). Références : TLFi « métaphore » (analogie, sans élément formel de comparaison) et TLFi « hyperbole » (exagération).

## Liste de contrôle

| Vérification                          | Résultat                                                                                                                                                          |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Schéma valide                         | oui (`pnpm validate:content`)                                                                                                                                     |
| Charte 1, exact                       | **non** : `trap.explanation`                                                                                                                                      |
| Charte 2, utilisable à l'oral         | oui                                                                                                                                                               |
| Charte 3, contextes                   | oui : trois situations de vie courante, une au travail                                                                                                            |
| Charte 4, naturel                     | oui                                                                                                                                                               |
| Charte 5, ton                         | oui : taquineries sans attaque sur l'identité                                                                                                                     |
| Charte 6, concis                      | oui                                                                                                                                                               |
| Charte 7, fictif                      | oui                                                                                                                                                               |
| Charte 8, original                    | oui : « champ de mines », « pile électrique » et « quartier général » sont des expressions d'usage courant, les phrases ne sont pas reprises des pages consultées |
| Niveau 1, famille Analogie (module 4) | oui                                                                                                                                                               |
| « tu » pour l'apprenant               | oui (le « vous » du voisin est une réplique de personnage)                                                                                                        |
| Définition recoupée dans deux sources | oui (`idea`)                                                                                                                                                      |
| Chaque exemple est une métaphore      | oui : illustration et les quatre exemples                                                                                                                         |

## Questions

| Question                           | Réponse unique                                     | Explication vraie                |
| ---------------------------------- | -------------------------------------------------- | -------------------------------- |
| `trap`                             | oui (indice 1)                                     | **règle trop large**, à corriger |
| `recognize[0]` pile électrique     | oui (indice 0)                                     | oui                              |
| `recognize[1]` trouve la métaphore | oui (indice 2) : hyperbole, comparaison, métaphore | oui                              |
| `recognize[2]` frigo               | oui (indice 1)                                     | oui                              |

Les thèmes (`applyTopics`, `freeTopics`) et les quatre répliques permettent une réponse avec une métaphore en moins de 20 secondes, sans donnée réelle.

## Références

- Métaphore : https://www.cnrtl.fr/definition/m%C3%A9taphore ; https://fr.wiktionary.org/wiki/m%C3%A9taphore
- Hyperbole : https://www.cnrtl.fr/definition/hyperbole ; https://fr.wiktionary.org/wiki/hyperbole
- Ours (personne peu sociable) : https://www.cnrtl.fr/definition/ours
- Quartier général : https://fr.wiktionary.org/wiki/quartier_g%C3%A9n%C3%A9ral
- Mur : https://fr.wiktionary.org/wiki/mur
- Fanfare (sens propre) : https://fr.wiktionary.org/wiki/fanfare
- Champ de mines : https://fr.wiktionary.org/wiki/champ_de_mines
- Renard : https://fr.wiktionary.org/wiki/renard
- Pile électrique : https://fr.wiktionary.org/wiki/pile_%C3%A9lectrique
- Ruche : https://www.cnrtl.fr/definition/ruche
- Désert : https://fr.wiktionary.org/wiki/d%C3%A9sert
