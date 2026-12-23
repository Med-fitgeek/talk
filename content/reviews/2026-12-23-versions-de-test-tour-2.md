| id                                 | verdict  |
| ---------------------------------- | -------- |
| excerpt.test-1-antithese           | accept   |
| excerpt.test-1-litote              | accept   |
| excerpt.test-2-anaphore            | accept   |
| excerpt.test-2-antithese           | accept   |
| excerpt.test-3-antithese           | accept   |
| excerpt.test-3-euphemisme          | accept   |
| excerpt.test-3-gradation           | accept   |
| excerpt.test-3-hyperbole           | accept   |
| excerpt.test-3-question-rhetorique | accept   |
| sentence.test-1-colis              | accept   |
| sentence.test-1-confiance          | accept   |
| sentence.test-1-doute              | accept   |
| sentence.test-1-effort             | accept   |
| sentence.test-1-enquete            | accept   |
| sentence.test-1-jardin             | accept   |
| sentence.test-1-raison             | accept   |
| sentence.test-1-regle              | accept   |
| sentence.test-1-reponse            | accept   |
| sentence.test-2-budget             | accept   |
| sentence.test-2-conseil            | accept   |
| sentence.test-2-delai              | escalate |
| sentence.test-2-mur                | accept   |
| sentence.test-2-obstacle           | accept   |
| sentence.test-2-poste              | accept   |
| sentence.test-2-qualite            | accept   |
| sentence.test-2-salle              | accept   |
| sentence.test-2-silence            | accept   |
| sentence.test-3-accord             | accept   |
| sentence.test-3-avantage           | accept   |
| sentence.test-3-dossier            | accept   |
| sentence.test-3-gene               | accept   |
| sentence.test-3-hausse             | escalate |
| sentence.test-3-idee               | accept   |
| sentence.test-3-loi                | accept   |
| sentence.test-3-role               | accept   |
| scenario.test-1-reunion-oubliee    | accept   |

# Relecture des versions de test, tour 2 (dernier)

Date : 2026-12-23. Relecteur : agent. 36 éléments : 34 accept, 2 escalate, 0 fix.

## Contrôles communs

- Toutes les corrections du tour 1 sont appliquées.
- Schéma, niveau 1, charte : conforme. Quasi-doublons : rien trouvé dans les situations, les sujets, les `vagueSentence` des mots ni les exemples de figures consultés.
- Comparabilité des extraits : les dix figures restent de difficulté comparable entre les trois versions. Les antithèses opposent chacune deux énoncés explicites, les euphémismes sont trois formules usuelles (décès, départs, refus).
- Phrases : « important » absent des listes n'est pas compté comme un oubli, le corpus le traite comme un terme vague.
- Références consultées le 2026-12-23 (pages CNRTL, Wiktionnaire pour la question rhétorique).

## Escalate

### sentence.test-2-delai

Les cinq verbes présents conviennent. Ligne en doute : `sentence` (pas d'oubli évident). Le TLFi donne « impartir (un délai) : accorder, fixer (un délai) », marqué comme terme de droit. L'absence de « impartir » compterait faux une réponse précise.

Question pour l'utilisateur : ajouter « impartir » à `accepted` ? Proposition du relecteur : oui.

Références : https://www.cnrtl.fr/definition/impartir ; https://www.cnrtl.fr/definition/allouer ; https://www.cnrtl.fr/definition/conc%C3%A9der

### sentence.test-3-hausse

Les neuf adjectifs présents conviennent. Ligne en doute : `sentence` (pas d'oubli évident). Le TLFi donne « augmentation notable » et « augmentation substantielle » parmi les syntagmes usuels, au sens d'important, considérable. Ni « notable » ni « substantiel » ne figurent dans la liste.

Question pour l'utilisateur : ajouter « notable » et « substantiel » à `accepted` ? Proposition du relecteur : oui.

Références : https://www.cnrtl.fr/definition/notable ; https://www.cnrtl.fr/definition/substantiel

## Accept

- **excerpt.test-1-antithese** : Correction appliquée : courriels très longs face à des réunions très courtes, plus d'hyperbole concurrente. Réf. : https://www.cnrtl.fr/definition/antith%C3%A8se
- **excerpt.test-1-litote** : Correction appliquée : négation du contraire, sans reprise de la fiche ni de la tournure « pas du tout ». Réf. : https://www.cnrtl.fr/definition/litote
- **excerpt.test-2-anaphore** : Correction appliquée : « demain » en tête de trois membres, plus d'opposition finale. Réf. : https://www.cnrtl.fr/definition/anaphore
- **excerpt.test-2-antithese** : Correction appliquée : deux situations mises face à face, difficulté alignée sur les versions 1 et 3. Réf. : https://www.cnrtl.fr/definition/antith%C3%A8se
- **excerpt.test-3-antithese** : Correction appliquée : « le premier » contre « le dernier », deux actions distinctes, pas de paradoxe. Réf. : https://www.cnrtl.fr/definition/antith%C3%A8se ; https://www.cnrtl.fr/definition/paradoxe
- **excerpt.test-3-euphemisme** : Correction appliquée : formule de refus adoucie, sans la négation qui appelait la litote. Réf. : https://www.cnrtl.fr/definition/euph%C3%A9misme ; https://www.cnrtl.fr/definition/litote
- **excerpt.test-3-gradation** : Correction appliquée : trois quantités croissantes, sans image. Réf. : https://www.cnrtl.fr/definition/gradation
- **excerpt.test-3-hyperbole** : Correction appliquée : exagération nette, image différente des exemples des fiches. Réf. : https://www.cnrtl.fr/definition/hyperbole
- **excerpt.test-3-question-rhetorique** : Correction appliquée : réponse évidente, plus de prétérition. Réf. : https://fr.wiktionary.org/wiki/question_rh%C3%A9torique
- **sentence.test-1-colis** : « recevoir » ajouté, « accepter » retiré. Réf. : https://www.cnrtl.fr/definition/recevoir ; https://www.cnrtl.fr/definition/r%C3%A9ceptionner ; https://www.cnrtl.fr/definition/r%C3%A9cup%C3%A9rer ; https://www.cnrtl.fr/definition/garder
- **sentence.test-1-confiance** : Les huit verbes conviennent. Réf. : https://www.cnrtl.fr/definition/recouvrer ; https://www.cnrtl.fr/definition/r%C3%A9tablir
- **sentence.test-1-doute** : « désaccord » retiré ; les sept noms conviennent après accord. Réf. : https://www.cnrtl.fr/definition/lever ; https://www.cnrtl.fr/definition/r%C3%A9serve ; https://www.cnrtl.fr/definition/interrogation ; https://www.cnrtl.fr/definition/flou
- **sentence.test-1-effort** : Les huit adjectifs conviennent. Réf. : https://www.cnrtl.fr/definition/consid%C3%A9rable ; https://www.cnrtl.fr/definition/soutenu
- **sentence.test-1-enquete** : Les six verbes conviennent. Réf. : https://www.cnrtl.fr/definition/lancer ; https://www.cnrtl.fr/definition/diligenter
- **sentence.test-1-jardin** : Les cinq verbes conviennent. Réf. : https://www.cnrtl.fr/definition/installer ; https://www.cnrtl.fr/definition/semer ; https://www.cnrtl.fr/definition/repiquer
- **sentence.test-1-raison** : Liste au singulier ; les sept noms conviennent. Réf. : https://www.cnrtl.fr/definition/motif ; https://www.cnrtl.fr/definition/mobile ; https://www.cnrtl.fr/definition/facteur
- **sentence.test-1-regle** : « dans le cas des » accepte les trois verbes sans changer de préposition. Réf. : https://www.cnrtl.fr/definition/appliquer ; https://www.cnrtl.fr/definition/valoir ; https://www.cnrtl.fr/definition/jouer
- **sentence.test-1-reponse** : Liste au masculin ; les huit adjectifs conviennent. Réf. : https://www.cnrtl.fr/definition/net ; https://www.cnrtl.fr/definition/concis ; https://www.cnrtl.fr/definition/percutant
- **sentence.test-2-budget** : Les sept verbes conviennent. Réf. : https://www.cnrtl.fr/definition/dresser ; https://www.cnrtl.fr/definition/arr%C3%AAter ; https://www.cnrtl.fr/definition/fixer
- **sentence.test-2-conseil** : Les huit adjectifs conviennent. Réf. : https://www.cnrtl.fr/definition/%C3%A9clair%C3%A9 ; https://www.cnrtl.fr/definition/opportun
- **sentence.test-2-mur** : Les six verbes conviennent. Réf. : https://www.cnrtl.fr/definition/%C3%A9difier ; https://www.cnrtl.fr/definition/%C3%A9riger ; https://www.cnrtl.fr/definition/%C3%A9lever ; https://www.cnrtl.fr/definition/monter
- **sentence.test-2-obstacle** : Les six noms conviennent après accord. Réf. : https://www.cnrtl.fr/definition/entrave ; https://www.cnrtl.fr/definition/emp%C3%AAchement ; https://www.cnrtl.fr/definition/verrou
- **sentence.test-2-poste** : Les six verbes conviennent : un poste est une « fonction précise, emploi », ce qui autorise « assumer » et « exercer ». Réf. : https://www.cnrtl.fr/definition/poste ; https://www.cnrtl.fr/definition/exercer ; https://www.cnrtl.fr/definition/assumer ; https://www.cnrtl.fr/definition/occuper
- **sentence.test-2-qualite** : Les cinq noms conviennent après accord. Réf. : https://www.cnrtl.fr/definition/atout ; https://www.cnrtl.fr/definition/arme ; https://www.cnrtl.fr/definition/vertu
- **sentence.test-2-salle** : Les quatre verbes conviennent. Réf. : https://www.cnrtl.fr/definition/retenir ; https://www.cnrtl.fr/definition/bloquer
- **sentence.test-2-silence** : Les sept adjectifs conviennent. Réf. : https://www.cnrtl.fr/definition/glacial ; https://www.cnrtl.fr/definition/absolu
- **sentence.test-3-accord** : Les six verbes conviennent. Réf. : https://www.cnrtl.fr/definition/d%C3%A9gager ; https://www.cnrtl.fr/definition/arracher ; https://www.cnrtl.fr/definition/sceller
- **sentence.test-3-avantage** : Les sept noms conviennent après accord. Réf. : https://www.cnrtl.fr/definition/b%C3%A9n%C3%A9fice ; https://www.cnrtl.fr/definition/atout ; https://www.cnrtl.fr/definition/force
- **sentence.test-3-dossier** : Le quasi-doublon avec la carte « ranger » est levé ; les quatre verbes conviennent. Réf. : https://www.cnrtl.fr/definition/classer ; https://www.cnrtl.fr/definition/trier ; https://www.cnrtl.fr/definition/ordonner
- **sentence.test-3-gene** : Les huit noms conviennent après élision. Réf. : https://www.cnrtl.fr/definition/flottement ; https://www.cnrtl.fr/definition/trouble ; https://www.cnrtl.fr/definition/confusion
- **sentence.test-3-idee** : Liste au masculin ; les huit adjectifs conviennent. Réf. : https://www.cnrtl.fr/definition/astucieux ; https://www.cnrtl.fr/definition/fut%C3%A9 ; https://www.cnrtl.fr/definition/malin
- **sentence.test-3-loi** : Les huit verbes conviennent ; « stipuler » est admis au sens courant de spécifier une règle (réservé au contrat en droit). Réf. : https://www.cnrtl.fr/definition/stipuler ; https://www.cnrtl.fr/definition/disposer ; https://www.cnrtl.fr/definition/%C3%A9noncer ; https://www.cnrtl.fr/definition/mentionner
- **sentence.test-3-role** : Les sept verbes conviennent. Réf. : https://www.cnrtl.fr/definition/r%C3%B4le ; https://www.cnrtl.fr/definition/endosser ; https://www.cnrtl.fr/definition/remplir ; https://www.cnrtl.fr/definition/exercer
- **scenario.test-1-reunion-oubliee** : Correction appliquée : le contexte pose la décision et la réplique est dite de vive voix ; enjeu clair, réponse courte possible, techniques adaptées.

## Point resté ouvert du tour 1 (hors verdicts)

La réponse attendue est la forme du dictionnaire : une réponse accordée (« claire » pour « clair ») peut être comptée fausse si la consigne ou la tolérance de correction ne le couvre pas.

## Remplaçants

Date : 2026-12-23. Relecteur : agent. Premier tour sur ces deux phrases : 0 accept, 2 fix, 0 escalate. Elles restent en `draft`.

| id                      | verdict |
| ----------------------- | ------- |
| sentence.test-2-recrues | fix     |
| sentence.test-3-wagon   | fix     |

Pour les deux : schéma, niveau 1, charte, passage vague et contexte suffisant sont conformes. Aucun quasi-doublon trouvé dans les situations et sujets d'entraînement ni dans les `vagueSentence` des mots. Difficulté comparable aux autres phrases de test. Ligne en défaut : `sentence` (pas d'oubli évident). Références consultées le 2026-12-23.

### sentence.test-2-recrues : fix

« recruter », « embaucher » et « engager » conviennent. Oubli : « intégrer », courant en entreprise (« intégrer dix personnes avant l'été »), qui précise « prendre » sans changer la syntaxe.

Correction attendue : `accepted: ["recruter", "embaucher", "engager", "intégrer"]`.

Références : https://www.cnrtl.fr/definition/recruter ; https://www.cnrtl.fr/definition/embaucher ; https://www.cnrtl.fr/definition/engager ; https://www.cnrtl.fr/definition/int%C3%A9grer

### sentence.test-3-wagon : fix

Les huit adjectifs présents conviennent. Oublis : « complet » (véhicule qui ne peut plus recevoir de personnes, donné comme synonyme de « bondé »), « blindé » (marqué argot, au sens de « bondé de monde », à admettre comme « bourré ») et « plein comme un œuf » (locution adjectivale, au même titre que « plein à craquer »).

Correction attendue : ajouter `"complet"`, `"blindé"` et `"plein comme un œuf"` à `accepted`.

Références : https://www.cnrtl.fr/definition/complet ; https://www.cnrtl.fr/synonymie/bond%C3%A9 ; https://fr.wiktionary.org/wiki/blind%C3%A9 ; https://fr.wiktionary.org/wiki/plein_comme_un_%C5%93uf

### Tour 2 (dernier)

Date : 2026-12-23. Relecteur : agent. Les corrections ci-dessus sont appliquées telles quelles ; aucun nouveau défaut. 2 accept, 0 escalate. Ces verdicts remplacent ceux du tableau.

| id                      | verdict final |
| ----------------------- | ------------- |
| sentence.test-2-recrues | accept        |
| sentence.test-3-wagon   | accept        |

Ils remplacent les phrases `sentence.test-2-delai` et `sentence.test-3-hausse` (escalate), qui restent en `draft`.
