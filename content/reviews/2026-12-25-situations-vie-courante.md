# Relecture : situations de vie courante (tour 1)

Date : 2026-12-25. Relecteur : agent (skill `review-content`).

Objet : 60 scénarios de vie courante en `draft` (ADR 0019, T12.5), niveau 1, les quatre registres.

Résultat : 51 `accept`, 8 `fix`, 1 `escalate`.

## Références et méthode

Rédaction originale sans notion lexicale à définir : pas de point de sens à vérifier, hors la remarque sur `ami-retard-chronique`. Jugement fondé sur la charte et la liste de contrôle (`specs/docs/content-validation.md`, sections 1 et 3), la roadmap (`specs/docs/modules/01-repartie.md`), les ADR 0019 et 0022, le schéma (`packages/shared/src/content.ts`) et les fiches `content/technique/`.

Quasi-doublons : les 60 brouillons comparés entre eux, aux scénarios d'entraînement validés et aux scénarios de test, ainsi qu'aux exemples des fiches de techniques.

Contrôles communs aux 60 : `setting: quotidien`, contextes qui tutoient l'apprenant, rien de réel ni d'identifiable.

## Verdicts

| Élément                      | Verdict  | Registre         | Schéma | Charte 1-8 | Niveau, registre, « tu » | Enjeu clair | Techniques | < 20 s | Quasi-doublon        |
| ---------------------------- | -------- | ---------------- | ------ | ---------- | ------------------------ | ----------- | ---------- | ------ | -------------------- |
| `ami-addition`               | fix      | informel         | ok     | ok         | ok                       | ok          | ok         | ok     | **oui**              |
| `ami-comparaison`            | accept   | informel         | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `ami-cuisine-brulee`         | fix      | humour           | ok     | ok         | ok                       | ok          | ok         | ok     | **oui**              |
| `ami-derniere-minute`        | accept   | informel         | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `ami-invitation-refusee`     | accept   | informel         | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `ami-jeu-video`              | accept   | humour           | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `ami-retard-chronique`       | accept   | informel         | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `amie-avis-tenue`            | accept   | humour           | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `amie-nouveau-groupe`        | accept   | informel         | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `amie-secret`                | accept   | informel         | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `banque-rendez-vous`         | accept   | pro-assertif     | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `boulangerie-file`           | accept   | pro-assertif     | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `bus-sac`                    | accept   | pro-diplomatique | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `cinema-bavardage`           | accept   | pro-diplomatique | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `coiffeur-conseil`           | escalate | informel         | ok     | ok         | **registre à trancher**  | ok          | ok         | ok     | non                  |
| `couple-depense`             | accept   | informel         | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `couple-film-endormi`        | accept   | humour           | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `couple-gps`                 | accept   | humour           | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `couple-oubli-date`          | accept   | informel         | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `couple-telephone-soir`      | accept   | informel         | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `couple-thermostat`          | accept   | humour           | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `couple-vaisselle`           | accept   | informel         | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `couple-week-end-famille`    | accept   | informel         | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `cousin-salaire`             | accept   | informel         | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `demarcheur-porte`           | accept   | pro-assertif     | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `file-attente-reproche`      | accept   | pro-diplomatique | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `frere-toujours-arrange`     | accept   | informel         | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `garagiste-facture`          | accept   | pro-assertif     | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `grand-pere-telephone`       | accept   | pro-diplomatique | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `groupe-message-ignore`      | accept   | informel         | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `guide-touriste`             | fix      | humour           | ok     | **4**      | ok                       | ok          | ok         | ok     | non                  |
| `hotel-chambre`              | accept   | pro-assertif     | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `livreur-absent`             | accept   | pro-assertif     | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `mere-rangement`             | accept   | informel         | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `oncle-metier`               | accept   | informel         | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `parc-chien`                 | accept   | pro-diplomatique | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `parents-demenagement`       | fix      | pro-diplomatique | ok     | ok         | ok                       | **non**     | ok         | ok     | non                  |
| `pere-conseil-voiture`       | accept   | informel         | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `salle-de-sport-resiliation` | accept   | pro-assertif     | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `serveur-plat-froid`         | accept   | pro-assertif     | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `soeur-emprunt`              | accept   | informel         | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `soiree-danse`               | accept   | humour           | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `soiree-depart-tot`          | fix      | informel         | ok     | **8**      | ok                       | ok          | ok         | ok     | **exemple de fiche** |
| `soiree-interrompu`          | accept   | informel         | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `soiree-metier-ennuyeux`     | accept   | humour           | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `soiree-ne-boit-pas`         | accept   | informel         | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `soiree-photo`               | fix      | humour           | ok     | **2, 4**   | ok                       | ok          | ok         | ok     | non                  |
| `soiree-provocation`         | accept   | informel         | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `tante-celibat`              | fix      | informel         | ok     | ok         | ok                       | ok          | ok         | ok     | **oui**              |
| `train-siege`                | accept   | pro-assertif     | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `trottoir-trottinette`       | accept   | pro-assertif     | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `vacances-chez-les-parents`  | fix      | informel         | ok     | **2, 4**   | ok                       | ok          | ok         | ok     | non                  |
| `vendeur-garantie`           | accept   | pro-assertif     | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `voisin-fete-samedi`         | accept   | pro-diplomatique | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `voisin-place-parking`       | accept   | pro-assertif     | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `voisin-poubelles`           | accept   | pro-assertif     | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `voisin-travaux`             | accept   | pro-diplomatique | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `voisine-colis`              | accept   | pro-diplomatique | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `voisine-rumeur`             | accept   | pro-diplomatique | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |
| `voisine-velo-hall`          | accept   | pro-diplomatique | ok     | ok         | ok                       | ok          | ok         | ok     | non                  |

## Corrections attendues

### scenario.ami-addition : fix

Défaut : Quasi-doublon : « tu vas compter » reprend la réplique de `scenario.pret-d-argent` (« tu ne vas pas compter pour si peu ? »), même reproche d'être regardant avec un ami.

Correction : Garder `context` et les techniques. Remplacer `theirLine` par « On coupe en deux, c'est plus simple, non ? ».

### scenario.ami-cuisine-brulee : fix

Défaut : Quasi-doublon de `scenario.test-1-cuisine` (ta cuisine moquée par ceux que tu reçois), que l'entraînement ne doit pas copier.

Correction : Remplacer `context` par « Tes amis te voient arriver au pique-nique avec une chaise pliante, une glacière et une lampe. », `theirLine` par « Tu emménages dans le parc ? », `suggestedTechniques` par `[technique.autoderision, technique.decalage-humoristique, technique.prendre-au-pied-de-la-lettre]`. Renommer en `scenario.pique-nique-equipe`.

### scenario.guide-touriste : fix

Défaut : Situation invraisemblable (charte 4) : l'apprenant parle la langue du pays et le serveur répond en français, sans que le contexte l'explique.

Correction : Remplacer `context` par « En voyage, tu essaies de commander dans la langue du pays ; le serveur, qui parle français, éclate de rire. ». Garder `theirLine` et les techniques.

### scenario.parents-demenagement : fix

Défaut : Interlocuteur absent du contexte : « Tu annonces que… » ne dit pas à qui, et « Et nous » reste sans référent (enjeu clair).

Correction : Remplacer `context` par « Tu annonces à tes parents que tu pars travailler à l'autre bout du pays. ».

### scenario.soiree-depart-tot : fix

Défaut : Reprend la situation et la réplique d'un exemple de la fiche `decalage-humoristique` (« Tu pars déjà ? Il est à peine dix heures. »), technique suggérée ici, dont la réponse modèle est donnée à l'apprenant (charte 8).

Correction : Remplacer `context` par « Tu arrives à une soirée avec vingt minutes d'avance, ton hôte passe encore l'aspirateur. » et `theirLine` par « Tu avais peur qu'il ne reste plus de chips ? ». Garder les techniques. Renommer en `scenario.soiree-en-avance`.

### scenario.soiree-photo : fix

Défaut : « Quelqu'un peut appeler la personne disparue ? » n'a pas de sens : on n'appelle pas une personne disparue et le lien avec la photo se perd (charte 2 et 4).

Correction : Remplacer `theirLine` par « C'est pour un avis de recherche ? ».

### scenario.tante-celibat : fix

Défaut : Quasi-doublon de `scenario.enfants-tante` : même tante, même intrusion dans la vie privée à une fête de famille, réponses interchangeables.

Correction : Remplacer `context` par « Au téléphone, ta tante te reproche de ne jamais prendre de nouvelles. », `theirLine` par « Ah, tu te souviens que j'existe ? », `suggestedTechniques` par `[technique.conceder-puis-contrer, technique.decalage-humoristique, technique.reformuler]`. Renommer en `scenario.tante-nouvelles`.

### scenario.vacances-chez-les-parents : fix

Défaut : La réplique parle d'amis que le contexte n'évoque pas ; « tout l'été » est peu crédible pour un actif ; « Tu préfères donc » sonne écrit (charte 2 et 4).

Correction : Remplacer `context` par « Tu annonces à ta mère que tu passeras une semaine de congés avec des amis plutôt que chez tes parents. » et `theirLine` par « Alors tu préfères tes amis à ta famille ? ».

## Arbitrage demandé

### scenario.coiffeur-conseil : escalate

Le registre `informel` convient-il quand la personne en face te vouvoie dans un service (coiffeur) ? La roadmap range l'informel du côté des amis, de la famille et du débat de comptoir ; les autres commerces et services du lot sont en `pro-assertif` ou `pro-diplomatique`. Proposition : `register: pro-diplomatique`, réplique inchangée.

## Remarques sans effet sur le verdict

- `ami-comparaison` : L'identifiant évoque une comparaison absente du texte (non visible par l'apprenant).
- `ami-derniere-minute` : Même ressort que `garde-du-chien` (chantage à l'amitié), situation et réplique différentes.
- `ami-invitation-refusee` : Thème proche de `test-3-week-end` (on se moque d'une soirée calme) ; déclencheur et réplique différents.
- `ami-retard-chronique` : « Tu n'es pas à la minute » : tour oral compris tel quel. Le CNRTL (https://www.cnrtl.fr/definition/minute) ne le traite pas, aucune référence ne permet d'en faire un défaut.
- `amie-avis-tenue` : Thème vestimentaire proche de `test-2-cravate` ; lieu, relation et réplique différents.
- `boulangerie-file` : Pendant inversé de `file-attente-reproche` (ici l'apprenant est la personne lésée).
- `couple-film-endormi` : Proche de `choix-du-film` par le motif (s'endormir devant un film), enjeu différent.
- `grand-pere-telephone` : Même décor que `toujours-au-travail` (téléphone à table), reproche différent.
- `groupe-message-ignore` : Proche d'un exemple de la fiche `exageration` (répondre tout de suite) sans en reprendre la situation ; cette technique n'est pas suggérée.
- `hotel-chambre` : « La même chose, à peu de chose près » est redondant mais plausible dans la bouche d'un réceptionniste.
- Niveau des techniques suggérées : 17 situations de niveau 1 ne suggèrent aucune des 5 techniques du niveau 1 (`ami-comparaison`, `ami-cuisine-brulee`, `ami-invitation-refusee`, `ami-jeu-video`, `amie-avis-tenue`, `amie-secret`, `boulangerie-file`, `cinema-bavardage`, `couple-film-endormi`, `couple-gps`, `couple-thermostat`, `guide-touriste`, `salle-de-sport-resiliation`, `soiree-danse`, `soiree-depart-tot`, `soiree-ne-boit-pas`, `soiree-photo`). Elles restent jouables en drill libre, mais n'imposent une technique qu'une fois les niveaux suivants atteints. L'ADR 0019 n'interdit pas ce cas.
