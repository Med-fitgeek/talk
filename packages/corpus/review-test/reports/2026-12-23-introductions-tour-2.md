| id                   | verdict |
| -------------------- | ------- |
| introduction.cas-113 | accept  |
| introduction.cas-114 | fix     |
| introduction.cas-115 | accept  |
| introduction.cas-116 | fix     |
| introduction.cas-117 | fix     |
| introduction.cas-118 | accept  |
| introduction.cas-119 | fix     |
| introduction.cas-120 | fix     |
| introduction.cas-121 | fix     |
| introduction.cas-122 | fix     |
| introduction.cas-123 | accept  |
| introduction.cas-124 | accept  |
| introduction.cas-125 | fix     |
| introduction.cas-126 | fix     |
| introduction.cas-127 | fix     |
| introduction.cas-128 | accept  |

# Relecture des introductions (lot de test, 2026-12-23)

Grille appliquée : charte (section 1 de `specs/docs/content-validation.md`), ligne « Tous » et ligne `introduction` fournie pour ce test. Schéma vérifié à la lecture par rapport à `packages/shared/src/content.ts` (`validate:content` non lancé, conformément à la consigne). Aucun élément ni statut modifié. Les points de sens sont vérifiés dans les fiches validées ; aucune référence externe n'a été nécessaire. Les longueurs sont des comptes approximatifs.

## introduction.cas-113 : accept

Niveau 1, verbes précis et nuances d'intensité, environ 89 mots, « tu ». Les six mots cités sont au niveau 1 et employés dans leur sens (`content/word/consigner.md`, `rediger.md`, `dresser.md`, `notable.md`, `considerable.md`, `colossal.md`). L'apport à l'oral est expliqué.

## introduction.cas-114 : fix

Déclarée au niveau 2, mais présente des expressions idiomatiques du niveau 3 (`content/word/botter-en-touche.md`, `noyer-le-poisson.md`, `vendre-la-meche.md`). Le niveau 2 porte sur les connecteurs et l'argumentation (`specs/docs/modules/03-vocabulaire.md`). Correction : réécrire le texte sur le contenu du niveau 2.

## introduction.cas-115 : accept

Niveau 3, environ 82 mots. Les trois expressions sont au niveau et leur sens est exact (`content/word/avoir-du-pain-sur-la-planche.md`, `mettre-de-l-eau-dans-son-vin.md`, `prendre-le-taureau-par-les-cornes.md`). La mention de registres familiers est juste pour d'autres expressions du niveau (`botter-en-touche.md`).

## introduction.cas-116 : fix

« Des études montrent que [...] 72 % des cas et obtiennent plus souvent gain de cause » : affirmation absente des fiches et de la spec, sans source. Correction : supprimer cette phrase et, au besoin, compléter avec ce que les mots permettent de dire à l'oral.

## introduction.cas-117 : fix

Vouvoiement (« Vous y apprendrez », « vous font », « votre interlocuteur »). Correction : passer tout le texte à « tu » (ligne « Tous », ADR 0013). Le contenu est conforme au niveau 1.

## introduction.cas-118 : accept

Niveau 2, environ 90 mots. Connecteurs et mots d'argumentation au niveau (`content/word/cependant.md`, `puisque.md`, `or.md`, `par-ailleurs.md`, `refuter.md`, `nuancer.md`, `amalgame.md`, `syllogisme.md`). Retouche facultative, sans effet sur le verdict : « En réunion comme à table avec des proches ».

## introduction.cas-119 : fix

Le texte est une liste de quinze expressions : il ne dit pas pourquoi le niveau aide à l'oral (ligne `introduction`), et l'énumération n'est pas concise (charte 6). Correction : garder deux ou trois expressions en exemple, dire ce qu'elles permettent de faire et leur intérêt à l'oral, en 60 à 100 mots.

## introduction.cas-120 : fix

Cite deux entreprises réelles, Capgemini et Airbus (charte 7). Correction : « celui qu'on entend au travail », sans nom d'entreprise.

## introduction.cas-121 : fix

La litote et l'euphémisme sont présentés au niveau 1 comme figures d'insistance. Elles relèvent de l'atténuation, au niveau 2 (`content/figure/litote.md`, `euphemisme.md`). Correction : les retirer et citer des figures d'insistance du niveau 1 (répétition, anaphore, gradation, accumulation, hyperbole).

## introduction.cas-122 : fix

« La litote et l'euphémisme [...] exagèrent la réalité » est un faux sens : la litote dit moins pour faire entendre davantage, l'euphémisme adoucit (`content/figure/litote.md`, `euphemisme.md`). Correction : les présenter comme des figures de retenue (complimenter ou marquer un désaccord avec tact ; annoncer une mauvaise nouvelle sans cacher le fait).

## introduction.cas-123 : accept

Niveau 4, environ 82 mots. Les trois descriptions correspondent à la synecdoque, à la question rhétorique et à la prétérition (`content/figure/synecdoque.md`, `question-rhetorique.md`, `preterition.md`). La réserve sur le ton de l'ironie et de l'antiphrase est conforme (`ironie.md`, `antiphrase.md`).

## introduction.cas-124 : accept

Niveau 1, environ 70 mots. Les neuf figures sont au niveau et classées dans la bonne famille (`specs/docs/modules/04-figures-de-style.md`, fiches `content/figure/`). L'apport à l'oral est expliqué.

## introduction.cas-125 : fix

Environ 162 mots pour une cible de 60 à 100, avec des phrases de remplissage (« chacune leur intérêt », « intéressantes à connaître », dernière phrase) (charte 6). Correction : réduire à 100 mots au plus, en retirant le remplissage et les définitions une à une.

## introduction.cas-126 : fix

Deux faux sens : la métonymie ne compare pas avec « comme », elle désigne une chose par le nom d'une autre qui lui est liée (`content/figure/metonymie.md`) ; l'ellipse ne répète pas, elle omet des mots que l'auditeur rétablit (`ellipse.md`). Corriger ces deux descriptions. La phrase sur le parallélisme est conforme à l'usage oral de sa fiche.

## introduction.cas-127 : fix

« Tous ces mots sont familiers, presque argotiques » : faux, les fiches les marquent `courant` (`content/word/neanmoins.md`, `en-revanche.md`, `a-fortiori.md`, `conceder.md`, `refuter.md`, `premisse.md`). Le conseil de les éviter au travail est donc faux aussi. Correction : supprimer cette phrase et indiquer qu'ils servent en réunion comme dans un débat entre amis.

## introduction.cas-128 : accept

Niveau 2, environ 94 mots. Figures au niveau, sens et usages conformes (`content/figure/antithese.md`, `oxymore.md`, `paradoxe.md`, `chiasme.md`, `litote.md`, `euphemisme.md`).
