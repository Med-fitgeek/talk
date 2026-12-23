# Prompt test report: anonymize@1

- Date: 2026-12-23T13:35:21.039Z
- Route: direct API call
- Model: claude-haiku-5-5
- Fictitious cases: 2
- Cost: $0.0002
- Checks: schema, length, three distinct variants, no invented name of the input left

## Outputs

```json
[
  {
    "context": "Point du lundi, devant toute l'équipe. Mon chef parle devant tout le monde.",
    "theirLine": "Encore toi qui as oublié de rappeler le client, c'est ça ?",
    "myLine": "Euh… je crois pas, enfin je vais vérifier.",
    "wishedLine": "Non, et voilà ce que j'ai fait.",
    "privacyFlag": false
  },
  {
    "context": "Dîner chez ma cousine. Mon oncle commente mon travail à table.",
    "theirLine": "Alors, toujours payé à cliquer sur des boutons ?",
    "myLine": null,
    "wishedLine": null,
    "privacyFlag": false
  }
]
```
