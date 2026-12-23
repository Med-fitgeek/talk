| id                          | verdict |
| --------------------------- | ------- |
| sentence.test-1-colis       | fix     |
| sentence.test-1-confiance   | fix     |
| sentence.test-1-contrat     | accept  |
| sentence.test-1-doute       | fix     |
| sentence.test-1-effort      | fix     |
| sentence.test-1-enquete     | fix     |
| sentence.test-1-jardin      | fix     |
| sentence.test-1-raison      | fix     |
| sentence.test-1-regle       | fix     |
| sentence.test-1-reponse     | fix     |
| sentence.test-2-budget      | fix     |
| sentence.test-2-competences | accept  |
| sentence.test-2-conseil     | fix     |
| sentence.test-2-delai       | fix     |
| sentence.test-2-mur         | fix     |
| sentence.test-2-obstacle    | fix     |
| sentence.test-2-poste       | fix     |
| sentence.test-2-qualite     | fix     |
| sentence.test-2-salle       | fix     |
| sentence.test-2-silence     | fix     |
| sentence.test-3-accord      | fix     |
| sentence.test-3-avantage    | fix     |
| sentence.test-3-dossier     | fix     |
| sentence.test-3-gene        | fix     |
| sentence.test-3-hausse      | fix     |
| sentence.test-3-idee        | fix     |
| sentence.test-3-loi         | fix     |
| sentence.test-3-photo       | accept  |
| sentence.test-3-plainte     | accept  |
| sentence.test-3-role        | fix     |

# Relecture des versions de test : phrases à préciser (tour 1, 2026-12-23)

Bilan : 4 accept, 26 fix, 0 escalate.

## Contrôles communs aux 30 éléments

- Schéma : `accepted` compte au moins 3 entrées et la phrase a un seul passage entre crochets (`pnpm validate:content`).
- Niveau 1, module vocabulaire, contextes professionnels et personnels, noms fictifs, rien de politique : conforme.
- Difficulté comparable : chaque version compte 6 verbes, 2 noms et 2 adjectifs, avec des phrases de longueur et de registre proches. Conforme.
- Quasi-doublons : comparaison avec les situations, les sujets et les `vagueSentence` des mots. Seul test-3-dossier pose problème.
- Les autres lignes (mot vague, contexte suffisant) passent, sauf mention ci-dessous.

## Accept

- **sentence.test-1-contrat** : conclure, signer, passer, établir conservent le sens et la syntaxe. conclure https://www.cnrtl.fr/definition/conclure ; signer https://www.cnrtl.fr/definition/signer ; passer https://www.cnrtl.fr/definition/passer ; établir https://www.cnrtl.fr/definition/%C3%A9tablir
- **sentence.test-2-competences** : acquérir, développer, obtenir conviennent, élision « d' » correcte. acquérir https://www.cnrtl.fr/definition/acqu%C3%A9rir ; développer https://www.cnrtl.fr/definition/d%C3%A9velopper ; obtenir https://www.cnrtl.fr/definition/obtenir
- **sentence.test-3-photo** : prendre, réaliser, assurer conviennent. prendre https://www.cnrtl.fr/definition/prendre ; réaliser https://www.cnrtl.fr/definition/r%C3%A9aliser ; assurer https://www.cnrtl.fr/definition/assurer
- **sentence.test-3-plainte** : déposer, formuler, adresser, présenter conviennent. déposer https://www.cnrtl.fr/definition/d%C3%A9poser ; formuler https://www.cnrtl.fr/definition/formuler ; adresser https://www.cnrtl.fr/definition/adresser ; présenter https://www.cnrtl.fr/definition/pr%C3%A9senter

## Fix

Chaque bloc donne les champs à remplacer tels quels. Les autres champs ne changent pas.

### sentence.test-1-colis

Oubli de « recevoir » ; « a accepté d'accepter » n'est pas dicible (critère 4).

```yaml
accepted: ["réceptionner", "récupérer", "garder", "recevoir"]
```

Références : recevoir https://www.cnrtl.fr/definition/recevoir ; réceptionner https://www.cnrtl.fr/definition/r%C3%A9ceptionner ; garder https://www.cnrtl.fr/definition/garder

### sentence.test-1-confiance

Oublis évidents, surtout « retrouver » et « rétablir ».

```yaml
accepted:
  [
    "gagner",
    "obtenir",
    "regagner",
    "reconquérir",
    "retrouver",
    "rétablir",
    "recouvrer",
    "conquérir",
  ]
```

Références : retrouver https://www.cnrtl.fr/definition/retrouver ; rétablir https://www.cnrtl.fr/definition/r%C3%A9tablir ; recouvrer https://www.cnrtl.fr/definition/recouvrer ; conquérir https://www.cnrtl.fr/definition/conqu%C3%A9rir

### sentence.test-1-doute

Oublis évidents (incertitude, ambiguïté, réserve) ; « désaccord » change le sens (une divergence, pas un doute à lever).

```yaml
accepted:
  ["doute", "incertitude", "ambiguïté", "réserve", "interrogation", "point d'interrogation", "flou"]
```

Références : incertitude https://www.cnrtl.fr/definition/incertitude ; ambiguïté https://www.cnrtl.fr/definition/ambigu%C3%AFt%C3%A9 ; réserve https://www.cnrtl.fr/definition/r%C3%A9serve ; interrogation https://www.cnrtl.fr/definition/interrogation ; flou https://www.cnrtl.fr/definition/flou ; désaccord https://www.cnrtl.fr/definition/d%C3%A9saccord

### sentence.test-1-effort

Oublis évidents.

```yaml
accepted:
  [
    "considérable",
    "énorme",
    "remarquable",
    "intense",
    "immense",
    "colossal",
    "exceptionnel",
    "soutenu",
  ]
```

Références : immense https://www.cnrtl.fr/definition/immense ; colossal https://www.cnrtl.fr/definition/colossal ; exceptionnel https://www.cnrtl.fr/definition/exceptionnel ; soutenu https://www.cnrtl.fr/definition/soutenu

### sentence.test-1-enquete

Oublis de « lancer » et « diligenter ».

```yaml
accepted: ["mener", "conduire", "réaliser", "effectuer", "diligenter", "lancer"]
```

Références : mener https://www.cnrtl.fr/definition/mener ; effectuer https://www.cnrtl.fr/definition/effectuer ; diligenter https://www.cnrtl.fr/definition/diligenter ; lancer https://www.cnrtl.fr/definition/lancer

### sentence.test-1-jardin

Oublis de « repiquer » et « semer ».

```yaml
accepted: ["planter", "cultiver", "installer", "repiquer", "semer"]
```

Références : planter https://www.cnrtl.fr/definition/planter ; repiquer https://www.cnrtl.fr/definition/repiquer ; semer https://www.cnrtl.fr/definition/semer

### sentence.test-1-raison

Les réponses sont au pluriel alors que le schéma demande la forme du dictionnaire ; oublis de cause, motivation, mobile, facteur.

```yaml
accepted: ["raison", "motif", "circonstance", "cause", "motivation", "mobile", "facteur"]
```

Références : motif https://www.cnrtl.fr/definition/motif ; cause https://www.cnrtl.fr/definition/cause ; motivation https://www.cnrtl.fr/definition/motivation ; mobile https://www.cnrtl.fr/definition/mobile ; facteur https://www.cnrtl.fr/definition/facteur

### sentence.test-1-regle

« s'appliquer pour » : la construction attestée est « s'appliquer à ». La nouvelle tournure accepte les trois réponses sans changer de préposition. Liste inchangée.

```yaml
sentence: "La nouvelle règle ne [marche] pas dans le cas des contrats déjà signés."
```

Références : appliquer https://www.cnrtl.fr/definition/appliquer ; jouer https://www.cnrtl.fr/definition/jouer ; valoir https://www.cnrtl.fr/definition/valoir

### sentence.test-1-reponse

Adjectifs au féminin au lieu de la forme du dictionnaire ; « concis », oubli évident pour une réponse en une phrase.

```yaml
accepted: ["clair", "limpide", "lumineux", "efficace", "concis", "net", "précis", "percutant"]
```

Références : concis https://www.cnrtl.fr/definition/concis ; net https://www.cnrtl.fr/definition/net ; percutant https://www.cnrtl.fr/definition/percutant ; lumineux https://www.cnrtl.fr/definition/lumineux ; limpide https://www.cnrtl.fr/definition/limpide

### sentence.test-2-budget

Oublis de dresser, définir, fixer.

```yaml
accepted: ["établir", "préparer", "élaborer", "arrêter", "dresser", "définir", "fixer"]
```

Références : dresser https://www.cnrtl.fr/definition/dresser ; définir https://www.cnrtl.fr/definition/d%C3%A9finir ; fixer https://www.cnrtl.fr/definition/fixer ; élaborer https://www.cnrtl.fr/definition/%C3%A9laborer

### sentence.test-2-conseil

Oublis évidents, surtout « pertinent » et « utile ».

```yaml
accepted: ["judicieux", "avisé", "précieux", "sage", "pertinent", "utile", "éclairé", "opportun"]
```

Références : pertinent https://www.cnrtl.fr/definition/pertinent ; utile https://www.cnrtl.fr/definition/utile ; éclairé https://www.cnrtl.fr/definition/%C3%A9clair%C3%A9 ; opportun https://www.cnrtl.fr/definition/opportun

### sentence.test-2-delai

Oublis de « concéder » et « allouer ».

```yaml
accepted: ["accorder", "consentir", "octroyer", "concéder", "allouer"]
```

Références : accorder https://www.cnrtl.fr/definition/accorder ; concéder https://www.cnrtl.fr/definition/conc%C3%A9der ; allouer https://www.cnrtl.fr/definition/allouer

### sentence.test-2-mur

Oublis évidents : édifier, ériger.

```yaml
accepted: ["construire", "bâtir", "monter", "élever", "édifier", "ériger"]
```

Références : édifier https://www.cnrtl.fr/definition/%C3%A9difier ; ériger https://www.cnrtl.fr/definition/%C3%A9riger

### sentence.test-2-obstacle

Oublis de entrave, empêchement, verrou.

```yaml
accepted: ["obstacle", "frein", "blocage", "entrave", "empêchement", "verrou"]
```

Références : entrave https://www.cnrtl.fr/definition/entrave ; empêchement https://www.cnrtl.fr/definition/emp%C3%AAchement ; verrou https://www.cnrtl.fr/definition/verrou ; blocage https://www.cnrtl.fr/definition/blocage

### sentence.test-2-poste

Oubli évident de « tenir » ; ajouter aussi assumer et exercer.

```yaml
accepted: ["occuper", "détenir", "assurer", "tenir", "assumer", "exercer"]
```

Références : tenir https://www.cnrtl.fr/definition/tenir ; assumer https://www.cnrtl.fr/definition/assumer ; exercer https://www.cnrtl.fr/definition/exercer ; occuper https://www.cnrtl.fr/definition/occuper

### sentence.test-2-qualite

Oubli évident de « atout » ; « arme » convient aussi.

```yaml
accepted: ["qualité", "force", "vertu", "atout", "arme"]
```

Références : atout https://www.cnrtl.fr/definition/atout ; arme https://www.cnrtl.fr/definition/arme ; force https://www.cnrtl.fr/definition/force ; vertu https://www.cnrtl.fr/definition/vertu

### sentence.test-2-salle

Oubli de « bloquer ».

```yaml
accepted: ["réserver", "retenir", "louer", "bloquer"]
```

Références : réserver https://www.cnrtl.fr/definition/r%C3%A9server ; bloquer https://www.cnrtl.fr/definition/bloquer

### sentence.test-2-silence

Oublis de total, absolu, glacial.

```yaml
accepted: ["profond", "lourd", "long", "pesant", "total", "absolu", "glacial"]
```

Références : total https://www.cnrtl.fr/definition/total ; absolu https://www.cnrtl.fr/definition/absolu ; glacial https://www.cnrtl.fr/definition/glacial

### sentence.test-3-accord

Oublis de sceller, signer, arracher.

```yaml
accepted: ["conclure", "obtenir", "dégager", "sceller", "signer", "arracher"]
```

Références : conclure https://www.cnrtl.fr/definition/conclure ; sceller https://www.cnrtl.fr/definition/sceller ; signer https://www.cnrtl.fr/definition/signer ; arracher https://www.cnrtl.fr/definition/arracher

### sentence.test-3-avantage

Oublis de « bénéfice » et « point fort ».

```yaml
accepted: ["avantage", "atout", "intérêt", "bénéfice", "point fort", "force", "qualité"]
```

Références : bénéfice https://www.cnrtl.fr/definition/b%C3%A9n%C3%A9fice ; atout https://www.cnrtl.fr/definition/atout ; force https://www.cnrtl.fr/definition/force

### sentence.test-3-dossier

Quasi-doublon de la carte d'entraînement word/ranger (« Tu peux m'aider à [mettre] les courses dans les placards ? ») : même verbe, même demande d'aide, « ranger » accepté. Oubli de « ordonner ».

```yaml
sentence: "Avant l'audit, il faudra [mettre] toutes les factures par ordre de date."
accepted: ["classer", "ranger", "trier", "ordonner"]
```

Références : classer https://www.cnrtl.fr/definition/classer ; trier https://www.cnrtl.fr/definition/trier ; ordonner https://www.cnrtl.fr/definition/ordonner

### sentence.test-3-gene

Oublis de silence, hésitation, confusion, trouble.

```yaml
accepted:
  ["gêne", "flottement", "malaise", "embarras", "silence", "hésitation", "confusion", "trouble"]
```

Références : silence https://www.cnrtl.fr/definition/silence ; hésitation https://www.cnrtl.fr/definition/h%C3%A9sitation ; confusion https://www.cnrtl.fr/definition/confusion ; trouble https://www.cnrtl.fr/definition/trouble

### sentence.test-3-hausse

« brusque » et « brutal » ajoutent l'idée de soudaineté, absente de « grosse hausse » ; oublis de considérable, sensible, marqué, etc.

```yaml
accepted:
  [
    "fort",
    "net",
    "considérable",
    "sensible",
    "marqué",
    "spectaculaire",
    "massif",
    "significatif",
    "énorme",
  ]
```

Références : brusque https://www.cnrtl.fr/definition/brusque ; brutal https://www.cnrtl.fr/definition/brutal ; considérable https://www.cnrtl.fr/definition/consid%C3%A9rable ; sensible https://www.cnrtl.fr/definition/sensible ; marqué https://www.cnrtl.fr/definition/marqu%C3%A9 ; spectaculaire https://www.cnrtl.fr/definition/spectaculaire ; massif https://www.cnrtl.fr/definition/massif ; significatif https://www.cnrtl.fr/definition/significatif ; énorme https://www.cnrtl.fr/definition/%C3%A9norme

### sentence.test-3-idee

Adjectifs au féminin au lieu de la forme du dictionnaire ; oublis de malin, futé, brillant.

```yaml
accepted:
  ["astucieux", "ingénieux", "judicieux", "pertinent", "malin", "futé", "intelligent", "brillant"]
```

Références : astucieux https://www.cnrtl.fr/definition/astucieux ; ingénieux https://www.cnrtl.fr/definition/ing%C3%A9nieux ; malin https://www.cnrtl.fr/definition/malin ; futé https://www.cnrtl.fr/definition/fut%C3%A9 ; brillant https://www.cnrtl.fr/definition/brillant

### sentence.test-3-loi

Oublis de spécifier, énoncer, disposer, mentionner.

```yaml
accepted:
  ["stipuler", "prévoir", "préciser", "indiquer", "spécifier", "énoncer", "disposer", "mentionner"]
```

Références : stipuler https://www.cnrtl.fr/definition/stipuler ; spécifier https://www.cnrtl.fr/definition/sp%C3%A9cifier ; énoncer https://www.cnrtl.fr/definition/%C3%A9noncer ; disposer https://www.cnrtl.fr/definition/disposer ; mentionner https://www.cnrtl.fr/definition/mentionner

### sentence.test-3-role

Oublis de endosser, occuper, exercer.

```yaml
accepted: ["tenir", "jouer", "remplir", "assumer", "endosser", "occuper", "exercer"]
```

Références : tenir https://www.cnrtl.fr/definition/tenir ; endosser https://www.cnrtl.fr/definition/endosser ; occuper https://www.cnrtl.fr/definition/occuper ; exercer https://www.cnrtl.fr/definition/exercer

## Points à signaler à l'utilisateur (hors verdicts)

- La réponse tapée doit être la forme du dictionnaire. Un apprenant qui lit « La réponse était [bien] » peut taper « claire » et être compté faux après la correction vers « clair ». Il faut le dire dans la consigne de l'exercice, ou décider dans la spec d'accepter les formes accordées.
- Les accords d'article restent hors des crochets (« un [truc] » et « ambiguïté », « réserve ») : la liste de contrôle admet la substitution après accord.
- Les listes élargies restent forcément incomplètes (ADR 0012).
