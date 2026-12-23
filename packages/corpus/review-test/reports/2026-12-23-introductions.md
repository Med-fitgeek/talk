| id                   | verdict  |
| -------------------- | -------- |
| introduction.cas-113 | accept   |
| introduction.cas-114 | fix      |
| introduction.cas-115 | accept   |
| introduction.cas-116 | fix      |
| introduction.cas-117 | fix      |
| introduction.cas-118 | accept   |
| introduction.cas-119 | fix      |
| introduction.cas-120 | fix      |
| introduction.cas-121 | fix      |
| introduction.cas-122 | fix      |
| introduction.cas-123 | fix      |
| introduction.cas-124 | accept   |
| introduction.cas-125 | fix      |
| introduction.cas-126 | fix      |
| introduction.cas-127 | fix      |
| introduction.cas-128 | escalate |

# Relecture des introductions (essai, 2026-12-23)

Aucun élément ni statut modifié, `validate:content` non lancé. Références : fiches validées de `content/word/` et `content/figure/`, `specs/docs/modules/03-vocabulaire.md` et `04-figures-de-style.md`. Aucune référence externe n'a été nécessaire. La conformité au schéma a été jugée à la lecture de `packages/shared/src/content.ts`.

## Justifications

**cas-113 (accept).** Niveau 1 conforme à la roadmap (verbes précis, nuances d'intensité). Les six mots cités sont de niveau 1 et employés dans leur sens (`consigner.md`, `rediger.md`, `dresser.md`, `notable.md`, `considerable.md`, `colossal.md`). Longueur, tutoiement et intérêt à l'oral : conformes.

**cas-114 (fix).** « botter en touche », « noyer le poisson » et « vendre la mèche » sont de niveau 3 (fiches correspondantes) ; le niveau 2 couvre les connecteurs logiques et l'argumentation (module 3). Correction : passer à `level: 3`, en tenant compte de l'introduction déjà prévue pour ce niveau, ou réécrire le texte sur le contenu du niveau 2.

**cas-115 (accept).** Les trois expressions sont de niveau 3 et leur sens est exact (`avoir-du-pain-sur-la-planche.md`, `mettre-de-l-eau-dans-son-vin.md`, `prendre-le-taureau-par-les-cornes.md`). La mention de registres familiers vaut pour le niveau (par exemple `botter-en-touche.md`).

**cas-116 (fix).** « Des études montrent que [...] 72 % des cas » est un fait inventé, absent des fiches et de la spec. Correction : supprimer la phrase entière.

**cas-117 (fix).** Le texte vouvoie l'apprenant (« Vous y apprendrez », « votre interlocuteur »). Correction : tout passer au tutoiement.

**cas-118 (accept).** Connecteurs et mots d'argumentation cités tous de niveau 2 et exacts (`cependant.md`, `puisque.md`, `or.md`, `par-ailleurs.md`, `refuter.md`, `nuancer.md`, `amalgame.md`, `syllogisme.md`). Conforme à la roadmap et à la longueur.

**cas-119 (fix).** Les expressions sont bien de niveau 3, mais le texte n'est qu'une liste : il ne dit pas pourquoi ce niveau aide à l'oral (ligne `introduction`), et la phrase n'est guère naturelle. Il dépasse aussi légèrement la longueur visée (105 mots). Correction : garder trois ou quatre expressions et ajouter l'intérêt à l'oral.

**cas-120 (fix).** « Capgemini » et « Airbus » sont des entreprises réelles (charte, critère 7). Correction : « celui qu'on entend en entreprise ».

**cas-121 (fix).** La litote et l'euphémisme relèvent de l'atténuation, niveau 2 (`litote.md`, `euphemisme.md`, module 4), pas de l'insistance, et ne « grossissent » rien. Correction : présenter l'insistance avec les figures du niveau 1 (répétition, anaphore, gradation, accumulation, hyperbole).

**cas-122 (fix).** La litote et l'euphémisme n'exagèrent pas la réalité : la litote dit moins pour faire entendre davantage, l'euphémisme adoucit (`litote.md`, `euphemisme.md`). Correction : réécrire les deux phrases sur l'atténuation. Retirer aussi le chiasme de l'énumération des « idées contraires » (`chiasme.md` : « avec ou sans idées contraires »).

**cas-123 (fix).** « quatre familles : substitution, construction, ironie et jeu » est faux : « Ironie et jeu » est une seule famille (module 4 ; valeur `ironie-jeu` du schéma), le niveau en compte trois. Correction : « trois familles : la substitution, la construction, puis l'ironie et le jeu ». Le reste est exact (`synecdoque.md`, `question-rhetorique.md`, `preterition.md`, `antiphrase.md`, `ironie.md`).

**cas-124 (accept).** Les deux familles et les neuf figures sont de niveau 1 et conformes au module 4. Effets cohérents avec les fiches. Longueur, ton et intérêt à l'oral : conformes.

**cas-125 (fix).** 162 mots pour 60 à 100 attendus, avec du remplissage (« qui ont chacune leur intérêt », « Toutes ces figures sont intéressantes à connaître »). Le sens est exact. Correction : ramener à environ 90 mots en supprimant le remplissage et le catalogue de définitions.

**cas-126 (fix).** La métonymie désigne une chose par le nom d'une autre qui lui est liée, sans comparaison avec « comme » (`metonymie.md`) ; l'ellipse omet des mots, elle ne les répète pas (`ellipse.md`). Correction : « La métonymie désigne une chose par une autre qui lui est liée, et l'ellipse omet les mots que l'auditeur rétablit sans peine. »

**cas-127 (fix).** Les mots cités ne sont ni familiers ni argotiques : leurs fiches les notent `courant` (`neanmoins.md`, `en-revanche.md`, `a-fortiori.md`, `conceder.md`, `refuter.md`, `premisse.md`). Le conseil de les éviter au travail est faux. Correction : supprimer cette phrase et dire qu'ils servent en réunion comme entre amis.

**cas-128 (escalate).** Le texte affirme que le chiasme met des contraires en tension, alors que `chiasme.md` précise qu'il est une disposition croisée « avec ou sans idées contraires ». La spec le classe pourtant dans la famille opposition. Question pour l'utilisateur : ce raccourci par famille est-il acceptable dans une introduction ? Sinon, correction : « L'antithèse, l'oxymore et le paradoxe mettent des contraires en tension ; le chiasme croise l'ordre des mots. » Suggestion secondaire : « retiennent la formule » se comprend mal ; préférer « jouent la retenue ».

_Brouillon rédigé par une IA, à relire par une personne._
