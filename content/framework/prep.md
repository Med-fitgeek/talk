---
id: framework.prep
kind: framework
module: structuration
level: 1
version: 1
status: validated
validatedBy: user
validatedAt: 2026-12-23
order: 1
sources: [redaction-interne]
name: PREP
steps:
  - key: point
    label: Point
    guidance: Votre réponse ou votre position, en une phrase, dès le début.
  - key: raison
    label: Raison
    guidance: Pourquoi vous pensez cela. Une raison forte vaut mieux que trois faibles.
  - key: exemple
    label: Exemple
    guidance: Un fait, un chiffre ou une anecdote concrète qui illustre la raison.
  - key: point-final
    label: Point
    guidance: Reprendre la position, éventuellement avec une proposition d'action.
useCases:
  - Donner son avis en réunion.
  - Répondre à une question directe.
  - Défendre une décision en peu de temps.
targetSeconds: [30, 60]
example:
  topic: "Faut-il passer les réunions d'équipe à 30 minutes ?"
  parts:
    point: "Oui, je pense qu'on devrait passer à 30 minutes."
    raison: "Une réunion courte oblige à préparer et à garder seulement les sujets qui demandent tout le monde."
    exemple: "La semaine dernière, sur une heure, on a passé vingt minutes sur un point qui concernait deux personnes."
    point-final: "Donc 30 minutes, avec un ordre du jour envoyé la veille. On peut l'essayer un mois."
counterExample: "Alors, c'est compliqué, parce qu'il y a des avantages, enfin, la semaine dernière par exemple c'était long, mais en même temps on a besoin de se voir, donc je ne sais pas, peut-être 30 minutes ?"
---

PREP est le cadre de base de Talk : il sert aussi de squelette aux réponses de repartie longues (technique `technique.prep-express`). La difficulté principale est le premier « Point » : énoncer sa position avant de la justifier.
