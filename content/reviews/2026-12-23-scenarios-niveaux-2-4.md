# Relecture : scénarios de niveaux 2 à 4 (tour 1)

Date : 2026-12-23. Relecteur : agent (skill `review-content`).

Objet : 36 scénarios en `draft` (12 pro diplomatique niveau 2, 12 informel niveau 3, 12 humour niveau 4).

Résultat : 27 `accept`, 9 `fix`, 0 `escalate`.

## Références et méthode

Rédaction originale sans point de sens lexical : aucune référence externe consultée. Jugement fondé sur la charte et la liste de contrôle (`specs/docs/content-validation.md`, sections 1 et 3), la roadmap (`specs/docs/modules/01-repartie.md`), le schéma (`packages/shared/src/content.ts`) et les fiches `content/technique/`.

Quasi-doublons : les 36 brouillons comparés entre eux, aux scénarios d'entraînement validés et aux scénarios de test. Le contenu des scénarios de test n'est pas reproduit ici.

## Contrôles communs

- Schéma valide (`pnpm validate:content`).
- Charte 2 à 8 : répliques dicibles, contextes pro ou personnels, ton sans méchanceté, concises, fictives, sans indice de copie.
- Niveau et registre conformes à la roadmap ; « tu » dans les contextes.
- Niveau de chaque technique suggérée inférieur ou égal à celui du scénario : OK pour les 36.
- Enjeu clair et réponse possible en moins de 20 secondes : OK pour les 36.

## Verdicts

| Élément                                  | Verdict | Techniques pertinentes | Quasi-doublon |
| ---------------------------------------- | ------- | ---------------------- | ------------- |
| `scenario.annulation-de-derniere-minute` | accept  | oui                    | non           |
| `scenario.bureau-en-desordre`            | fix     | oui                    | oui           |
| `scenario.chef-change-d-avis`            | accept  | oui                    | non           |
| `scenario.chemise-tachee`                | accept  | oui                    | non           |
| `scenario.choix-du-film`                 | accept  | oui                    | non           |
| `scenario.client-interne-mecontent`      | accept  | oui                    | non           |
| `scenario.code-refait`                   | accept  | oui                    | non           |
| `scenario.collegue-a-cran`               | accept  | oui                    | non           |
| `scenario.conges-pendant-livraison`      | fix     | oui                    | oui           |
| `scenario.credit-oublie`                 | accept  | oui                    | non           |
| `scenario.cuisine-du-dimanche`           | fix     | oui                    | oui           |
| `scenario.debat-du-bar`                  | accept  | oui                    | non           |
| `scenario.demande-de-raccourci`          | accept  | oui                    | non           |
| `scenario.demenagement`                  | accept  | oui                    | non           |
| `scenario.desaccord-architecture`        | accept  | oui                    | non           |
| `scenario.enfants-tante`                 | accept  | oui                    | non           |
| `scenario.expert-en-bricolage`           | accept  | oui                    | non           |
| `scenario.imprimante`                    | fix     | oui                    | oui           |
| `scenario.jeu-de-societe`                | fix     | non                    | non           |
| `scenario.karaoke`                       | accept  | oui                    | non           |
| `scenario.lunettes-sur-la-tete`          | accept  | oui                    | non           |
| `scenario.memoire-des-prenoms`           | accept  | oui                    | non           |
| `scenario.photo-d-equipe`                | fix     | oui                    | oui           |
| `scenario.plante-morte`                  | accept  | oui                    | non           |
| `scenario.pret-d-argent`                 | accept  | oui                    | non           |
| `scenario.priorites-du-chef`             | fix     | oui                    | oui           |
| `scenario.regime-biscuits`               | fix     | oui                    | oui           |
| `scenario.reunion-du-soir`               | accept  | oui                    | non           |
| `scenario.sport-abandonne`               | accept  | oui                    | non           |
| `scenario.stagiaire-vexe`                | fix     | oui                    | oui           |
| `scenario.support-a-ta-place`            | accept  | oui                    | non           |
| `scenario.tableur-adore`                 | accept  | oui                    | non           |
| `scenario.toujours-au-travail`           | accept  | oui                    | non           |
| `scenario.velo-pluie`                    | accept  | oui                    | non           |
| `scenario.visio-micro-coupe`             | accept  | oui                    | non           |
| `scenario.voiture-garee`                 | accept  | oui                    | non           |

## Corrections attendues

### scenario.conges-pendant-livraison : fix

Quasi-doublon : trop proche de `scenario.test-3-absence`.

Correction : Remplacer `context` par « Ton responsable veut te faire changer de bureau pour la deuxième fois cette année. » et `theirLine` par « Tu ne vas pas t'accrocher à une chaise, quand même ? ». Garder les techniques. Renommer en `scenario.changement-de-bureau`.

### scenario.priorites-du-chef : fix

Quasi-doublon : trop proche de `scenario.test-1-priorite`.

Correction : Remplacer `context` par « Ton responsable veut que tu reçoives toutes les alertes de l'équipe sur ton téléphone personnel. » et `theirLine` par « Ce ne sont que des notifications, ça ne va pas te gêner ? ». Garder les techniques. Renommer en `scenario.alertes-sur-ton-telephone`.

### scenario.stagiaire-vexe : fix

Quasi-doublon : trop proche de `scenario.test-2-relecture`.

Correction : Remplacer `context` par « Une nouvelle recrue n'apprécie pas que tu lui demandes un point chaque soir. » et `theirLine` par « Tu as peur que je ne travaille pas, c'est ça ? ». Garder les techniques. Renommer en `scenario.point-du-soir`.

### scenario.cuisine-du-dimanche : fix

Quasi-doublon : trop proche de `scenario.test-1-cuisine`.

Correction : Remplacer `context` par « Ton frère te regarde emballer un cadeau d'anniversaire. », garder `theirLine`, et mettre `suggestedTechniques: [technique.retourner-la-question, technique.conceder-puis-contrer]`. Renommer en `scenario.paquet-cadeau`.

### scenario.bureau-en-desordre : fix

Quasi-doublon : trop proche de `scenario.test-1-camera`.

Correction : Remplacer `context` par « Un collègue te surprend en train de parler à ton écran. » et `theirLine` par « Il te répond, au moins ? ». Garder les techniques. Renommer en `scenario.parler-a-son-ecran`.

### scenario.photo-d-equipe : fix

Quasi-doublon : trop proche de `scenario.test-3-coiffure`.

Correction : Garder `context` et remplacer `theirLine` par « On peut savoir qui a validé cette pose de rockeur ? ». Garder les techniques.

### scenario.imprimante : fix

Quasi-doublon dans le lot : la réplique reprend celle de `scenario.plante-morte` (« Tu lui as fait quoi ? »), avec la même personnification d'un objet.

Correction : Remplacer `theirLine` par « Elle t'a vu venir, c'est ça ? ». Garder `context` et les techniques.

### scenario.regime-biscuits : fix

Quasi-doublon dans le lot : même enjeu que `scenario.sport-abandonne` (une bonne résolution abandonnée dont on se moque).

Correction : Remplacer `context` par « Tu reprends une troisième part de gâteau devant tout le monde. » et `theirLine` par « Tu assures le nettoyage du plat, c'est ça ? ». Garder les techniques. Renommer en `scenario.troisieme-part`.

### scenario.jeu-de-societe : fix

Technique suggérée non pertinente : « Tu as triché » ne contient aucune expression imagée, alors que la fiche `prendre-au-pied-de-la-lettre` répond au sens littéral d'une formule figurée.

Correction : Mettre `suggestedTechniques: [technique.demander-une-precision, technique.retourner-la-question]`.

## Remarques

- `scenario.demenagement` : Remarque sans effet sur le verdict : la situation est proche du premier exemple de la fiche `nommer-le-procede` (ultimatum d'amitié), qui donne déjà une réponse. Les fiches sont hors du périmètre des quasi-doublons demandé.
