# Relecture : cinq leçons de techniques, vague 2

Date : 2026-12-25. Relecteur : agent (skill `review-content`), sans accès au raisonnement du rédacteur. Aucun appel à une API payante.

| Élément                               | Verdict | Défaut principal                               |
| ------------------------------------- | ------- | ---------------------------------------------- |
| `lesson.disque-raye`                  | fix     | deux questions de reconnaissance devinables    |
| `lesson.pont-vers-son-message`        | accept  | aucun                                          |
| `lesson.recadrer`                     | accept  | aucun                                          |
| `lesson.nommer-le-procede`            | fix     | une seconde réponse défendable au piège        |
| `lesson.prendre-au-pied-de-la-lettre` | fix     | un exemple sans sens, reconnaissance devinable |

`pont-vers-son-message` et `recadrer` passent à `validated` (`validatedBy: agent`, `validatedAt: 2026-12-25`). Les trois autres restent en `draft`, sans modification.

## Liste de contrôle

| Contrôle                                                                 | disque | pont | recadrer | nommer                 | pied     |
| ------------------------------------------------------------------------ | ------ | ---- | -------- | ---------------------- | -------- |
| Schéma `Lesson`                                                          | OK     | OK   | OK       | OK                     | OK       |
| Technique appliquée, conforme à la fiche                                 | OK     | OK   | OK       | OK                     | un échec |
| Oral et naturel                                                          | OK     | OK   | OK       | un échec               | échecs   |
| Contextes, concision, fictif, ton, tutoiement, pas de guillemets doublés | OK     | OK   | OK       | OK                     | OK       |
| Une seule réponse défendable                                             | OK     | OK   | OK       | échec (`trap`)         | OK       |
| Réponse non devinable, distracteurs proches                              | échec  | OK   | OK       | échec (`recognize[0]`) | échec    |
| `speaker` et `line` exploitables par le correcteur                       | OK     | OK   | OK       | OK                     | un échec |

Les index commencent à 0. Les `answer` ne changent pas, sauf mention.

## `lesson.disque-raye` : fix

1. `recognize[1]` : la bonne réponse est la plus longue, les deux autres sont fausses à la simple lecture. `options` :
   - `"Elle accorde un point pour ouvrir une négociation."`
   - `"Elle écoute sans rien donner de neuf à contester."`
   - `"Elle adoucit le refus en laissant une porte ouverte."`
2. `recognize[2]` : la bonne réponse se repère à sa longueur et à sa précision. `options` : `"Quand l'autre paraît vraiment très déçu."`, `"Quand l'autre insiste pour la troisième fois."`, `"Quand un fait nouveau change la situation."` (`answer: 2`)

Suggestion non bloquante : `illustration.to` : `"Le même refus, redit"`.

## `lesson.pont-vers-son-message` : accept

Suggestion non bloquante : `examples[3].text`, « C'est que je voudrais » est un peu raide : `"« Tu as encore regardé des annonces ? » Toi : « Quelques-unes. D'ailleurs, je voudrais qu'on parle de la date du déménagement. »"`

## `lesson.recadrer` : accept

Suggestion non bloquante : `recognize[1].options`, pour des distracteurs plus proches : `"La solidité au lieu du prix"`, `"La nouveauté au lieu de la solidité"`, `"La solidité au lieu de la nouveauté"` (`answer: 2`).

## `lesson.nommer-le-procede` : fix

1. `trap.options[0]` nomme aussi une manœuvre (culpabiliser) : un apprenant peut la défendre, car la leçon ne dit nulle part qu'on vise la phrase et jamais la personne (règle de la fiche). Elle se distingue aussi par le ton, faute de proposer une autre date.
   - `idea` : `"Quand la phrase de l'autre te piège, tu dis calmement ce qu'elle fait (un faux choix, un « toujours », une question qui contient sa réponse), sans viser la personne, puis tu reviens au sujet."`
   - `trap.options[0]` : `"« Tu essaies de me faire culpabiliser, là. Dimanche non, samedi matin oui. »"`
2. `recognize[0]` : la bonne réponse est la seule construite (refus du choix puis geste concret).
   - `options[2]` : `"« Je tiens aux deux, tu le sais bien. Ce soir, je coupe à sept heures. »"`
   - `explanation` : `"Elle désigne le choix forcé puis revient au sujet. La première accepte le choix, la dernière le refuse sans le nommer."`
3. `examples[4].text` : « la phrase me note d'avance » ne se comprend pas. `"« Si vous étiez correct, vous me laisseriez la place. » Toi : « Là, la phrase me donne tort d'avance. Parlons de la place : on alterne les semaines ? »"`

Suggestion non bloquante : `recognize[1].options[2]`, éliminée d'office car la réplique n'est pas une question : `"Une culpabilité glissée dans la phrase"`.

## `lesson.prendre-au-pied-de-la-lettre` : fix

1. `examples[1].text` (affiché) : on ne tresse pas un seul poil. `"« Tu as vraiment un poil dans la main ! » Toi : « Oui, et je songe à lui mettre un ruban. »"`
2. `examples[4].text` : « se ruiner » n'est pas une image à prendre à la lettre et la réponse sur la jambe gauche n'a pas de sens. `"« Tu as des fourmis dans les jambes ou quoi ? » Toi : « Oui, et je cherche la reine pour négocier leur départ. »"`
3. `recognize[0]` : la bonne réponse recopie presque l'exemple de la fiche et se repère au ton.
   - `quote` : `"« Tu as la grosse tête, toi ! »"`
   - `options` : `"« Oui, bientôt je ne saluerai plus que sur rendez-vous. »"`, `"« C'est vrai, il va me falloir un bonnet sur mesure. »"`, `"« Dis donc, tu n'es pas mal non plus dans le genre. »"` (`answer: 1`)
   - `explanation` : `"La réponse traite la grosse tête comme une affaire de taille, donc de bonnet. Les autres parlent de vanité ou renvoient la pique."`
4. `recognize[1]` : distracteurs non plausibles. `options` : `"Elle se défend de ressembler à un ogre."`, `"Elle détourne la conversation vers les voisins."`, `"Elle prend l'ogre de l'image pour un vrai ogre."` (`answer: 2`)
5. `recognize[2]` : « blesse l'autre » est faux (le reproche vise celui qui répond) et la réponse se devine au ton. `options` : `"Quand la pique cache un vrai reproche."`, `"Quand la pique vise un petit défaut réel."`, `"Quand la pique exagère beaucoup les faits."` (`answer: 0`)
6. `challengeLines[3].line` : « pipelette » n'offre pas d'image à prendre au propre. `"Tu es un vrai moulin à paroles aujourd'hui."`

Suggestion non bloquante : `trap.explanation`, la troisième option conteste plus qu'elle n'accepte : `"Les autres réponses parlent de maladresse. Ici, on parle des vraies mains et de leurs gants."`

## Références de sens

- https://fr.wiktionary.org/wiki/au_pied_de_la_lettre
- https://fr.wiktionary.org/wiki/avoir_un_c%C5%93ur_d%E2%80%99artichaut
- https://fr.wiktionary.org/wiki/avoir_un_poil_dans_la_main
- https://fr.wiktionary.org/wiki/avoir_deux_mains_gauches
- https://fr.wiktionary.org/wiki/avoir_la_main_verte
- https://fr.wiktionary.org/wiki/avoir_les_yeux_plus_gros_que_le_ventre
- https://fr.wiktionary.org/wiki/avoir_la_grosse_t%C3%AAte
- https://fr.wiktionary.org/wiki/avoir_des_fourmis_dans_les_jambes
- https://fr.wiktionary.org/wiki/moulin_%C3%A0_paroles
- https://fr.wiktionary.org/wiki/pipelette
- https://fr.wiktionary.org/wiki/recadrer
