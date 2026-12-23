# Relecture : scénarios ouverts à PREP express (tour 1)

Date : 2026-12-23. Relecteur : agent (skill `review-content`).

Objet : huit scénarios passés en version 2, avec `technique.prep-express` ajoutée à `suggestedTechniques`.

## Références

Un scénario ne contient ni définition ni point de sens lexical : aucune référence externe n'a été consultée. Le jugement repose sur la charte et la liste de contrôle (`specs/docs/content-validation.md`, sections 1 et 3), la roadmap (`specs/docs/modules/01-repartie.md`), le schéma (`packages/shared/src/content.ts`) et la fiche `content/technique/prep-express.md`.

## Contrôles communs aux huit éléments

| Contrôle                       | Résultat                                                                                                                        |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Schéma valide                  | OK (`pnpm validate:content`)                                                                                                    |
| Charte 1, exact                | OK : aucune définition ni théorie                                                                                               |
| Charte 2 et 4, oral et naturel | OK : répliques dicibles telles quelles                                                                                          |
| Charte 3, contexte             | OK : contexte professionnel                                                                                                     |
| Charte 5, ton                  | OK : ferme sans agressivité, cohérent avec `pro-assertif`                                                                       |
| Charte 6, concis               | OK : une phrase                                                                                                                 |
| Charte 7, fictif               | OK : aucune personne, entreprise ou marque réelle                                                                               |
| Charte 8, original             | OK : aucun indice de copie                                                                                                      |
| Cohérence avec la roadmap      | OK : niveau 1, registre pro assertif. La technique porte `requires: framework.prep` et reste disponible quel que soit le niveau |

## Verdicts

Les réponses citées sont des essais du relecteur pour vérifier qu'un Point, Raison, Exemple, Point tient naturellement en moins de 20 secondes. Elles ne font pas partie du corpus.

### scenario.apport-annuel : accept

- Enjeu clair : OK (évaluation du travail de l'année).
- Techniques suggérées pertinentes : OK.
- Réponse en moins de 20 secondes : OK.
- PREP express : naturelle. La critique appelle une position et une preuve. « J'ai surtout fiabilisé nos livraisons. C'était notre point faible en janvier. Depuis mars, aucune mise en production n'a été annulée. Voilà mon apport principal. »

### scenario.deja-gere : accept

- Enjeu clair : OK (se voir confier ou non un sujet plus gros).
- Techniques suggérées pertinentes : OK.
- Réponse en moins de 20 secondes : OK.
- PREP express : naturelle, avec un Point honnête. « Pas de cette taille, mais je peux le mener. Je sais découper un gros sujet. La refonte de la facturation, je l'ai livrée en trois lots. Donc je le prends, avec un point chaque semaine. »

### scenario.equipe-trop-chere : accept

- Enjeu clair : OK (arbitrage budgétaire).
- Techniques suggérées pertinentes : OK.
- Réponse en moins de 20 secondes : OK.
- PREP express : naturelle. La question en « pourquoi » attend une raison. « Ce surcoût est justifié. Mon équipe assure les astreintes. Le mois dernier, une panne de nuit a été réglée avant l'ouverture. On paie la continuité du service. »

### scenario.garantie-delais : accept

- Enjeu clair : OK (confiance dans une négociation de contrat).
- Techniques suggérées pertinentes : OK.
- Réponse en moins de 20 secondes : OK.
- PREP express : naturelle. La méfiance porte sur un point précis et attend un argument. « Notre découpage en étapes. Vous voyez l'avancement tous les quinze jours. Sur notre dernier projet, un écart a été repéré tôt et rattrapé. Vous ne découvrirez pas un retard à la fin. »

### scenario.mauvais-outil : accept

- Enjeu clair : OK (remise en cause d'une décision).
- Techniques suggérées pertinentes : OK.
- Réponse en moins de 20 secondes : OK.
- PREP express : naturelle. « Je ne dirais pas une erreur. Il répondait au besoin du moment. Il nous a permis de livrer la première version en trois semaines. Avec ce qu'on savait, c'était le bon choix. »

### scenario.pas-nouveau : accept

- Enjeu clair : OK (faire retenir son idée).
- Techniques suggérées pertinentes : OK.
- Réponse en moins de 20 secondes : OK.
- PREP express : naturelle. La remarque est une objection de réunion, pas une taquinerie. « Oui, et c'est un atout. Le risque est plus faible. L'équipe voisine l'a testé, on peut reprendre ses réglages. Autant profiter de ce qui marche. »

### scenario.pas-ton-role : accept

- Enjeu clair : OK (défendre sa prise d'initiative).
- Techniques suggérées pertinentes : OK.
- Réponse en moins de 20 secondes : OK.
- PREP express : naturelle. « J'aimerais quand même m'en charger. Je bute sur ce problème chaque semaine. Lundi encore, il m'a pris la matinée. Si personne n'est dessus, je le prends. »

### scenario.trop-petits : accept

- Enjeu clair : OK (être retenu par un grand compte).
- Techniques suggérées pertinentes : OK.
- Réponse en moins de 20 secondes : OK.
- PREP express : naturelle. « Notre taille joue pour vous. Vous parlez directement à ceux qui construisent le produit. Un de nos clients obtient ses réponses dans la journée. Vous seriez un client suivi de près. »

## Bilan

8 `accept`, 0 `fix`, 0 `escalate`. La technique est à conserver sur les huit scénarios. Les huit éléments passent en `status: validated`, `validatedBy: agent`, `validatedAt: 2026-12-23`.

## Écart de procédure

En lisant les éléments, le relecteur a affiché par erreur tout le dossier `content/scenario/`, y compris des scénarios hors lot. Ils n'ont servi à aucun verdict. Aucun rapport antérieur n'a été ouvert.
