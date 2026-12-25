# Relecture : situations de vie courante (tour 2)

Date : 2026-12-25. Relecteur : agent (skill `review-content`).

Objet : les 8 scénarios en `fix` au tour 1 (`2026-12-25-situations-vie-courante.md`), après correction.

Résultat : 8 `accept`, 0 `fix`, 0 `escalate`. Sur le lot de 60 : 59 validés, 1 en attente d'arbitrage.

## Références et méthode

Aucun point de sens lexical à vérifier. Chaque correction comparée au texte attendu au tour 1, puis relue sur la charte et la liste de contrôle (`specs/docs/content-validation.md`, sections 1 et 3).

## Verdicts

| Élément                                                 | Correction appliquée | Défaut levé                         | Verdict |
| ------------------------------------------------------- | -------------------- | ----------------------------------- | ------- |
| `scenario.ami-addition`                                 | conforme             | quasi-doublon avec `pret-d-argent`  | accept  |
| `scenario.pique-nique-equipe` (ex `ami-cuisine-brulee`) | conforme             | quasi-doublon avec `test-1-cuisine` | accept  |
| `scenario.guide-touriste`                               | conforme             | situation invraisemblable           | accept  |
| `scenario.parents-demenagement`                         | conforme             | interlocuteur absent                | accept  |
| `scenario.soiree-en-avance` (ex `soiree-depart-tot`)    | conforme             | exemple de fiche repris             | accept  |
| `scenario.soiree-photo`                                 | conforme             | réplique sans sens                  | accept  |
| `scenario.tante-nouvelles` (ex `tante-celibat`)         | conforme             | quasi-doublon avec `enfants-tante`  | accept  |
| `scenario.vacances-chez-les-parents`                    | conforme             | amis non introduits, tour écrit     | accept  |

## En attente

- `scenario.coiffeur-conseil` reste en `draft` : question de registre posée au tour 1, à trancher par l'utilisateur.
