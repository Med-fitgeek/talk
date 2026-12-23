# Prompt test report: notebook-variants@1

- Date: 2026-12-23T13:35:21.041Z
- Route: direct API call
- Model: claude-haiku-5-5
- Fictitious cases: 2
- Cost: $0.0004
- Checks: schema, length, three distinct variants, no invented name of the input left

## Outputs

```json
[
  {
    "variants": [
      {
        "context": "Réunion d'équipe du mardi, en visio, toute l'équipe est connectée. Ta responsable prend la parole devant tout le monde.",
        "theirLine": "Encore toi qui as laissé le dossier fournisseur en attente, c'est ça ?"
      },
      {
        "context": "Comité de suivi trimestriel, les autres services écoutent. Ton supérieur te reprend à voix haute sur un point précis.",
        "theirLine": "Tu n'as toujours pas envoyé le rapport aux partenaires, n'est-ce pas ?"
      },
      {
        "context": "Stand-up du matin, debout devant l'équipe. Ton chef fait le tour des tâches et s'arrête sur la tienne.",
        "theirLine": "Toujours pas de retour sur la maquette, c'est encore ton retard qui bloque tout ?"
      }
    ]
  },
  {
    "variants": [
      {
        "context": "Repas de famille un dimanche. Ton beau-frère, qui ne se déplace jamais sans commentaire, lance la conversation sur ton nouveau poste.",
        "theirLine": "Ah, te voilà dans la paperasse maintenant ? Tu as trouvé un vrai boulot, au moins ?"
      },
      {
        "context": "Pot de départ d'un ancien collègue entre amis. Un copain de longue date plaisante devant tout le monde sur ta reconversion.",
        "theirLine": "Alors, c'est vrai que tu passes tes journées à taper sur un clavier ? Ça ne doit pas être bien fatigant !"
      },
      {
        "context": "Anniversaire de ta tante, autour de la table. Une cousine éloignée, qui te connaît à peine, s'adresse à toi devant les invités.",
        "theirLine": "Toujours dans ton petit bureau à faire semblant de travailler ? Moi, je ne comprendrai jamais ces métiers-là."
      }
    ]
  }
]
```
