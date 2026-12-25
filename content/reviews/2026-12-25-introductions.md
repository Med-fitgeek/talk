# Relecture : introductions de niveaux (version 2), 2026-12-25

Éléments : les 7 introductions de vocabulaire et de figures, réécrites selon l'ADR 0020 (deux phrases au plus, vie courante). Premier tour, relecteur indépendant.

Résultat : 4 `accept`, 3 `fix`, 0 `escalate`.

## Contrôles communs

| Contrôle                                      | Résultat (7 éléments)                                                                                       |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Schéma (`Introduction`)                       | conforme ; vérifié par `pnpm validate:content`                                                              |
| Sources (`redaction-interne`)                 | clé présente dans `content/SOURCES.md`                                                                      |
| ADR 0020 : deux phrases au plus               | conforme (2 phrases chacun)                                                                                 |
| ADR 0020 : vie courante                       | conforme ; l'ADR, plus récent, explique l'absence d'exemple professionnel dans plusieurs textes (critère 3) |
| « tu » quand le texte s'adresse à l'apprenant | conforme                                                                                                    |
| Charte 6 (concis), 7 (fictif), 8 (original)   | conforme ; aucune personne ou marque réelle, aucun texte repéré comme copié dans les pages consultées       |

Les mots cités en exemple (« néanmoins », « dès lors », « botter en touche », « arbitrer », etc.) figuraient déjà dans la version 1 validée du même niveau (diff git). Les fiches du corpus n'ont pas été ouvertes.

## introduction.figures-1 : accept

- Charte 1 (exact) : ok. « Compare, répète, monte en puissance » couvre analogie et insistance ([comparaison](https://www.cnrtl.fr/definition/comparaison), [anaphore](https://www.cnrtl.fr/definition/anaphore), [gradation](https://www.cnrtl.fr/definition/gradation)).
- Charte 2, 4, 5 : ok. Charte 3 : ok (contexte personnel).
- Roadmap niveau 1 (analogie et insistance) : cohérent.

## introduction.figures-2 : fix

- Charte 1 : ok pour l'opposition et l'atténuation ([antithèse](https://www.cnrtl.fr/definition/antith%C3%A8se), [euphémisme](https://www.cnrtl.fr/definition/euph%C3%A9misme)).
- Charte 2, 3, 5 : ok. « coloc » est familier ([Wiktionnaire](https://fr.wiktionary.org/wiki/coloc)), adapté au contexte.
- Charte 4 (naturel) : défaut. « Fais se cogner deux idées » : le TLFi marque « se cogner à, contre » familier, au sens de se heurter à quelque chose, et ne l'atteste pas pour des idées qui s'opposent ([cogner](https://www.cnrtl.fr/definition/cogner)). Le verbe attesté pour des idées ou des objections est « se heurter » ([heurter](https://www.cnrtl.fr/definition/heurter)).
- Roadmap niveau 2 : cohérent.
- Correction : « Fais se heurter deux idées pour trancher, ou adoucis tes mots pour dire une chose délicate. Utile quand ton coloc oublie la vaisselle pour la troisième fois. »

## introduction.figures-4 : accept

- Charte 1 : ok. « de biais » au sens d'indirectement ([biais](https://www.cnrtl.fr/definition/biais)) ; « désigne autrement » ([périphrase](https://www.cnrtl.fr/definition/p%C3%A9riphrase)) ; « fausse question » ([question rhétorique](https://fr.wiktionary.org/wiki/question_rh%C3%A9torique)) ; [ironie](https://www.cnrtl.fr/definition/ironie). Les trois exemples ne couvrent pas toute la famille « construction », ce qu'une accroche n'a pas à faire.
- Charte 2 à 5 : ok ; la mise en garde sur l'ironie est juste de ton.
- Roadmap niveau 4 (substitution, construction, ironie et jeu) : cohérent.

## introduction.vocabulaire-1 : accept

- Charte 1 : ok ; « troquer X contre Y » au sens de remplacer ([troquer](https://www.cnrtl.fr/definition/troquer)).
- Charte 2 à 5 : ok.
- Roadmap niveau 1 (verbes précis, nuances d'intensité) : les deux volets sont présents (« faire », « dire » ; « important »).

## introduction.vocabulaire-2 : fix

- Charte 1 : ok pour les connecteurs ([néanmoins](https://www.cnrtl.fr/definition/n%C3%A9anmoins), [en revanche](https://fr.wiktionary.org/wiki/en_revanche), [dès lors](https://fr.wiktionary.org/wiki/d%C3%A8s_lors)).
- Charte 2 à 5 : ok.
- Cohérence avec la roadmap : défaut. Le niveau 2 est « Connecteurs logiques et vocabulaire de l'argumentation » (`specs/docs/modules/03-vocabulaire.md`) ; le texte n'annonce que les connecteurs et omet la moitié du niveau.
- Correction : « « Néanmoins », « en revanche », « dès lors » montrent où tu vas ; « concéder » et « étayer » t'aident à construire ton argument. Avec ces mots, tu défends ton choix de vacances sans perdre personne en route. » ([concéder](https://www.cnrtl.fr/definition/conc%C3%A9der), [étayer](https://www.cnrtl.fr/definition/%C3%A9tayer))

## introduction.vocabulaire-3 : fix

- Charte 1 : ok ([botter en touche](https://fr.wiktionary.org/wiki/botter_en_touche), marqué familier ; [couper la poire en deux](https://fr.wiktionary.org/wiki/couper_la_poire_en_deux), sans marque).
- Charte 2, 3, 5 : ok.
- Charte 4 : défaut de syntaxe. « Certaines sont familières » n'a pas d'antécédent : le mot « expressions » manque, et le seul nom féminin qui précède est « une image », au singulier.
- Roadmap niveau 3 (expressions idiomatiques) : cohérent.
- Correction : « Ces expressions remplacent une longue explication par une image, comme « botter en touche » ou « couper la poire en deux ». Certaines sont familières, alors choisis selon la personne en face. »

## introduction.vocabulaire-4 : accept

- Charte 1 : ok ([arbitrer](https://www.cnrtl.fr/definition/arbitrer), [jalon](https://www.cnrtl.fr/definition/jalon), [échéance](https://www.cnrtl.fr/definition/%C3%A9ch%C3%A9ance)).
- Charte 2 à 5 : ok ; contextes professionnel et personnel.
- Roadmap niveau 4 (vocabulaire professionnel soutenu) : cohérent.

## Second tour

Éléments : `figures-2`, `vocabulaire-2`, `vocabulaire-3`, relus par un nouveau relecteur indépendant.

Résultat : 3 `accept`, 0 `fix`, 0 `escalate`. Les trois corrections du premier tour sont appliquées mot pour mot.

Contrôles communs : schéma (`Introduction`), source `redaction-interne` présente dans `content/SOURCES.md`, deux phrases, vie courante (ADR 0020), « tu », charte 6, 7 et 8 : conformes.

### introduction.figures-2 : accept

- Correction appliquée : « Fais se heurter deux idées ».
- Charte 1 : ok. « se heurter » s'emploie pour des choses abstraites qui s'opposent ([heurter](https://www.cnrtl.fr/definition/heurter)) ; « adoucir » des paroles ([adoucir](https://www.cnrtl.fr/definition/adoucir)) ; « trancher » au sens de décider ou de prendre position nettement ([trancher](https://www.cnrtl.fr/definition/trancher)).
- Charte 2 à 5 : ok (contexte personnel).
- Roadmap niveau 2 (opposition et atténuation) : cohérent.

### introduction.vocabulaire-2 : accept

- Correction appliquée : les deux volets du niveau (connecteurs, argumentation) sont annoncés.
- Charte 1 : ok ([néanmoins](https://www.cnrtl.fr/definition/n%C3%A9anmoins), [en revanche](https://fr.wiktionary.org/wiki/en_revanche), [dès lors](https://fr.wiktionary.org/wiki/d%C3%A8s_lors), [concéder](https://www.cnrtl.fr/definition/conc%C3%A9der), [étayer](https://www.cnrtl.fr/definition/%C3%A9tayer)).
- Charte 2 à 5 : ok (contexte personnel).
- Roadmap niveau 2 : cohérent.

### introduction.vocabulaire-3 : accept

- Correction appliquée : « Ces expressions » donne un antécédent à « Certaines ».
- Charte 1 : ok ([botter en touche](https://fr.wiktionary.org/wiki/botter_en_touche), sens figuré familier ; [couper la poire en deux](https://fr.wiktionary.org/wiki/couper_la_poire_en_deux), sans marque).
- Charte 2 à 5 : ok.
- Roadmap niveau 3 (expressions idiomatiques) : cohérent.
