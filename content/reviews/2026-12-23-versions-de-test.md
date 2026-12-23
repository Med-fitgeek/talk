# Relecture des versions de test (extraits, situations, sujets)

| id                                 | verdict |
| ---------------------------------- | ------- |
| excerpt.test-1-anaphore            | accept  |
| excerpt.test-1-antithese           | fix     |
| excerpt.test-1-comparaison         | accept  |
| excerpt.test-1-euphemisme          | accept  |
| excerpt.test-1-gradation           | accept  |
| excerpt.test-1-hyperbole           | accept  |
| excerpt.test-1-litote              | fix     |
| excerpt.test-1-metaphore           | accept  |
| excerpt.test-1-personnification    | accept  |
| excerpt.test-1-question-rhetorique | accept  |
| excerpt.test-2-anaphore            | fix     |
| excerpt.test-2-antithese           | fix     |
| excerpt.test-2-comparaison         | accept  |
| excerpt.test-2-euphemisme          | accept  |
| excerpt.test-2-gradation           | accept  |
| excerpt.test-2-hyperbole           | accept  |
| excerpt.test-2-litote              | accept  |
| excerpt.test-2-metaphore           | accept  |
| excerpt.test-2-personnification    | accept  |
| excerpt.test-2-question-rhetorique | accept  |
| excerpt.test-3-anaphore            | accept  |
| excerpt.test-3-antithese           | fix     |
| excerpt.test-3-comparaison         | accept  |
| excerpt.test-3-euphemisme          | fix     |
| excerpt.test-3-gradation           | fix     |
| excerpt.test-3-hyperbole           | fix     |
| excerpt.test-3-litote              | accept  |
| excerpt.test-3-metaphore           | accept  |
| excerpt.test-3-personnification    | accept  |
| excerpt.test-3-question-rhetorique | fix     |
| scenario.test-1-camera             | accept  |
| scenario.test-1-cuisine            | accept  |
| scenario.test-1-formation          | accept  |
| scenario.test-1-priorite           | accept  |
| scenario.test-1-reunion-oubliee    | fix     |
| scenario.test-2-cravate            | accept  |
| scenario.test-2-estimation         | accept  |
| scenario.test-2-relecture          | accept  |
| scenario.test-2-retard             | accept  |
| scenario.test-2-teletravail        | accept  |
| scenario.test-3-absence            | accept  |
| scenario.test-3-coiffure           | accept  |
| scenario.test-3-demo-ratee         | accept  |
| scenario.test-3-idee-reprise       | accept  |
| scenario.test-3-week-end           | accept  |
| topic.test-1-bureau-calme          | accept  |
| topic.test-1-cadeau-surprise       | accept  |
| topic.test-2-outil-nouveau         | accept  |
| topic.test-2-sport-groupe          | accept  |
| topic.test-3-ecrit-oral            | accept  |
| topic.test-3-liste-courses         | accept  |

Date : 2026-12-23. Relecteur : agent (tour 1). 51 éléments : 41 accept, 10 fix, 0 escalate.

## Méthode

Liste de contrôle « Tous », `excerpt`, `scenario`, `topic` et « Élément de test » de specs/docs/content-validation.md, charte (section 1), ADR 0012. Comparaison avec les situations et sujets d'entraînement, les `vagueSentence` des mots et les exemples des fiches figures. « ok » signifie que toutes les lignes applicables passent. Les situations et les sujets ne portent aucun point de sens à vérifier : aucune référence.

## Comparabilité des versions

- Situations : chaque version a 5 situations, avec la même répartition (1 humour, 1 informel, 2 pro assertif, 1 pro diplomatique). Longueur et pression comparables.
- Sujets : 2 par version, difficulté comparable.
- Extraits : les mêmes dix figures dans les trois versions. Les écarts de difficulté constatés (antithèse version 2, euphémisme version 3) sont traités en fix ; la version 3 concentrait le plus de figures concurrentes. À revérifier au tour 2.

## Détail par élément

- **excerpt.test-1-anaphore** : accept, ok. « Ici » repris en tête de trois membres ; figure nette, exemple inédit. Réf. : https://fr.wiktionary.org/wiki/anaphore
- **excerpt.test-1-antithese** : fix. Ligne en échec : `excerpt` (aucune autre figure de la liste) ; les autres passent. Défaut : « Interminables » est une hyperbole (sens hyperbolique « qui dure très longtemps »), qui concurrence l'antithèse. Correction attendue : text: « Ses courriels sont très longs, alors que ses réunions durent à peine cinq minutes. » Réf. : https://www.cnrtl.fr/definition/antith%C3%A8se ; https://fr.wiktionary.org/wiki/antith%C3%A8se ; https://fr.wiktionary.org/wiki/interminable
- **excerpt.test-1-comparaison** : accept, ok. Rapprochement marqué par « comme » ; image orale, sans reprise de la fiche. Réf. : https://fr.wiktionary.org/wiki/comparaison
- **excerpt.test-1-euphemisme** : accept, ok. « Nous a quittés » adoucit la mort, que l'âge rend claire. Réf. : https://fr.wiktionary.org/wiki/euph%C3%A9misme
- **excerpt.test-1-gradation** : accept, ok. Trois durées croissantes ; aucune autre figure concurrente. Réf. : https://fr.wiktionary.org/wiki/gradation
- **excerpt.test-1-hyperbole** : accept, ok. « Un siècle » exagère nettement l'attente. Réf. : https://fr.wiktionary.org/wiki/hyperbole
- **excerpt.test-1-litote** : fix. Ligne en échec : « Élément de test » (quasi-doublon) et `excerpt` (reprise de la fiche) ; les autres passent. Défaut : Calque de l'exemple de `figure.litote` « Ta démo de ce matin, ce n'était pas mal du tout : le client veut signer. » (même négation « pas … du tout », suivie de la preuve). Correction attendue : text: « Trois assiettes déjà : je crois que ta cuisine ne me déplaît pas. » Réf. : https://fr.wiktionary.org/wiki/litote
- **excerpt.test-1-metaphore** : accept, ok. « Ruche » sans outil de comparaison. Réf. : https://fr.wiktionary.org/wiki/m%C3%A9taphore
- **excerpt.test-1-personnification** : accept, ok. L'imprimante « décide » : conduite humaine prêtée à une chose. Réf. : https://fr.wiktionary.org/wiki/personnification
- **excerpt.test-1-question-rhetorique** : accept, ok. Réponse évidente (personne) ; formule naturelle. Réf. : https://fr.wiktionary.org/wiki/question_rh%C3%A9torique
- **excerpt.test-2-anaphore** : fix. Ligne en échec : `excerpt` (aucune autre figure de la liste) ; les autres passent. Défaut : La chute « et ce soir rien » oppose les travaux de demain au vide de ce soir : antithèse en plus de l'anaphore. Correction attendue : text: « Demain les cartons, demain la peinture, demain les meubles. » Réf. : https://fr.wiktionary.org/wiki/anaphore ; https://www.cnrtl.fr/definition/antith%C3%A8se ; https://fr.wiktionary.org/wiki/antith%C3%A8se
- **excerpt.test-2-antithese** : fix. Ligne en échec : « Élément de test » (difficulté comparable) ; les autres passent. Défaut : L'opposition tient à deux adjectifs (« petite », « grands ») dans un seul lien de cause à effet, sans deux idées mises face à face ; bien plus difficile à reconnaître que la version 1. Correction attendue : text: « Elle parle beaucoup à la machine à café, mais elle ne dit rien en réunion. » Réf. : https://www.cnrtl.fr/definition/antith%C3%A8se ; https://fr.wiktionary.org/wiki/antith%C3%A8se
- **excerpt.test-2-comparaison** : accept, ok. Rapprochement marqué par « comme ». Réf. : https://fr.wiktionary.org/wiki/comparaison
- **excerpt.test-2-euphemisme** : accept, ok. « Réduction de ses effectifs » adoucit l'annonce de départs. Réf. : https://fr.wiktionary.org/wiki/euph%C3%A9misme
- **excerpt.test-2-gradation** : accept, ok. Intensité vocale croissante en trois temps. Réf. : https://fr.wiktionary.org/wiki/gradation
- **excerpt.test-2-hyperbole** : accept, ok. Démesure évidente de la pile. Réf. : https://fr.wiktionary.org/wiki/hyperbole
- **excerpt.test-2-litote** : accept, ok. Négation du contraire, avec la preuve qui montre qu'il faut entendre davantage. Réf. : https://fr.wiktionary.org/wiki/litote
- **excerpt.test-2-metaphore** : accept, ok. « Labyrinthe » attribué au tableur sans outil de comparaison. Réf. : https://fr.wiktionary.org/wiki/m%C3%A9taphore
- **excerpt.test-2-personnification** : accept, ok. La chaudière tousse et se plaint : traits humains. Réf. : https://fr.wiktionary.org/wiki/personnification
- **excerpt.test-2-question-rhetorique** : accept, ok. Réponse évidente (non) ; tour oral courant. Réf. : https://fr.wiktionary.org/wiki/question_rh%C3%A9torique
- **excerpt.test-3-anaphore** : accept, ok. « Plus de » repris en tête de trois membres. Réf. : https://fr.wiktionary.org/wiki/anaphore
- **excerpt.test-3-antithese** : fix. Ligne en échec : `excerpt` (aucune autre figure de la liste) ; les autres passent. Défaut : Une même chose produit l'effet contraire à celui attendu : se lit comme un paradoxe (`figure.paradoxe`, même famille et même niveau, donc proposable parmi les choix). Correction attendue : text: « Il arrive le premier au bureau, mais il rend ses dossiers le dernier. » Réf. : https://www.cnrtl.fr/definition/antith%C3%A8se ; https://fr.wiktionary.org/wiki/antith%C3%A8se ; https://www.cnrtl.fr/definition/paradoxe
- **excerpt.test-3-comparaison** : accept, ok. Rapprochement marqué par « pareille à » ; un peu plus écrit que « comme », mais dicible. Réf. : https://fr.wiktionary.org/wiki/comparaison
- **excerpt.test-3-euphemisme** : fix. Ligne en échec : `excerpt` (aucune autre figure de la liste) et difficulté comparable ; les autres passent. Défaut : La formule passe par une négation (« n'a pas été retenu »), ce qui invite à répondre litote ; les versions 1 et 2 n'ont pas cette ambiguïté. Correction attendue : text: « Nous avons choisi de poursuivre avec d'autres profils. » Réf. : https://fr.wiktionary.org/wiki/euph%C3%A9misme ; https://fr.wiktionary.org/wiki/litote
- **excerpt.test-3-gradation** : fix. Ligne en échec : `excerpt` (aucune autre figure de la liste) ; les autres passent. Défaut : « Goutte », « filet », « torrent » désignent les demandes par image : métaphore en plus de la gradation. Correction attendue : text: « Depuis lundi, on a reçu deux demandes, puis vingt, puis deux cents. » Réf. : https://fr.wiktionary.org/wiki/gradation ; https://fr.wiktionary.org/wiki/m%C3%A9taphore ; https://fr.wiktionary.org/wiki/torrent
- **excerpt.test-3-hyperbole** : fix. Ligne en échec : « Élément de test » (quasi-doublon) et `excerpt` (reprise de la fiche) ; les autres passent. Défaut : Reprend l'image de l'exemple de `figure.gradation` « … une vraie faim, et là je pourrais dévorer la table. » (faim qui dévore un meuble). Correction attendue : text: « J'ai tellement soif que je pourrais vider une piscine. » Réf. : https://fr.wiktionary.org/wiki/hyperbole
- **excerpt.test-3-litote** : accept, ok. « Je ne dirais pas non » fait entendre une forte envie. Réf. : https://fr.wiktionary.org/wiki/litote
- **excerpt.test-3-metaphore** : accept, ok. « Éponge » sans outil de comparaison, image aussitôt explicitée. Réf. : https://fr.wiktionary.org/wiki/m%C3%A9taphore
- **excerpt.test-3-personnification** : accept, ok. Le dossier « regarde d'un air de reproche ». Réf. : https://fr.wiktionary.org/wiki/personnification
- **excerpt.test-3-question-rhetorique** : fix. Ligne en échec : `excerpt` (aucune autre figure) ; les autres passent. Défaut : « Faut-il vraiment rappeler que… » dit la chose en feignant d'hésiter à la dire : prétérition (`figure.preterition`, même famille et même niveau). Correction attendue : text: « Qui laisserait ses clés sur la porte en partant en vacances ? » Réf. : https://fr.wiktionary.org/wiki/question_rh%C3%A9torique ; https://fr.wiktionary.org/wiki/pr%C3%A9t%C3%A9rition
- **scenario.test-1-camera** : accept, ok. Pique claire, réponse courte possible, techniques adaptées.
- **scenario.test-1-cuisine** : accept, ok. Taquinerie familiale légère, enjeu clair, réponse courte possible.
- **scenario.test-1-formation** : accept, ok. Refus net, enjeu clair ; concéder ou demander une précision s'applique.
- **scenario.test-1-priorite** : accept, ok. Arbitrage de priorité à tenir ; pro assertif défendable, demander une précision s'applique.
- **scenario.test-1-reunion-oubliee** : fix. Ligne en échec : « Tous » (critère 4, naturel) et `scenario` ; les autres passent. Défaut : « T'écrit puis vient te voir » est confus (la réplique est-elle écrite ou dite ?) et le contexte ne pose pas la décision en cause. Correction attendue : context: « Un collègue d'une autre équipe vient te voir, vexé, après une décision prise par ton équipe. »
- **scenario.test-2-cravate** : accept, ok. Pique légère et naturelle, sans rabaisser.
- **scenario.test-2-estimation** : accept, ok. Estimation contestée ; distinct de « trop-lent » et « delai-impossible ».
- **scenario.test-2-relecture** : accept, ok. Tension à désamorcer, registre diplomatique juste.
- **scenario.test-2-retard** : accept, ok. Taquinerie entre amies, réponse courte possible.
- **scenario.test-2-teletravail** : accept, ok. Négociation claire, objection classique et dicible.
- **scenario.test-3-absence** : accept, ok. Remise en cause avant les congés, enjeu clair.
- **scenario.test-3-coiffure** : accept, ok. Pique humoristique sur une coupe, sans attaque d'identité.
- **scenario.test-3-demo-ratee** : accept, ok. Critique après échec, enjeu clair ; « client fictif » suit l'usage du corpus.
- **scenario.test-3-idee-reprise** : accept, ok. Désaccord à traiter avec tact, réplique naturelle.
- **scenario.test-3-week-end** : accept, ok. Ironie amicale, réponse courte possible.
- **topic.test-1-bureau-calme** : accept, ok. Question « A ou B », répondable en 60 s, contexte professionnel.
- **topic.test-1-cadeau-surprise** : accept, ok. Question « Faut-il », contexte personnel, distincte de « cadeau-ou-experience ».
- **topic.test-2-outil-nouveau** : accept, ok. Question d'équipe ouverte, sans connaissance spécialisée.
- **topic.test-2-sport-groupe** : accept, ok. Loisir et non santé ; question « A ou B » ouverte.
- **topic.test-3-ecrit-oral** : accept, ok. Communication d'équipe, avis argumentable en 60 s.
- **topic.test-3-liste-courses** : accept, ok. Vie pratique ; dilemme voisin de « vacances-organisees » (prévoir ou improviser) mais situation différente.
