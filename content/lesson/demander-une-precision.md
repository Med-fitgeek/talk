---
id: lesson.demander-une-precision
kind: lesson
module: repartie
level: 1
version: 1
status: validated
validatedBy: agent
validatedAt: 2026-12-25
sources: [redaction-interne]
target: technique.demander-une-precision
idea: "Quand le reproche est flou, tu poses une question calme pour savoir de quoi il s'agit. Tu réponds ensuite à un fait, sans avoir à te défendre contre un « toujours »."
illustration:
  from: "« Tu ne fais jamais rien ici. »"
  to: "De quoi parle-t-on ?"
  sentence: "Qu'est-ce que tu aurais voulu que je fasse cette semaine ?"
examples:
  - situation: "En famille"
    text: "« Tu ne prends jamais de nouvelles. » Toi : « Tu penses à un moment en particulier ? »"
  - situation: "Entre amis"
    text: "« Avec toi, tout est compliqué. » Toi : « Qu'est-ce qui a été compliqué samedi ? »"
  - situation: "En couple"
    text: "« Tu ne m'écoutes pas. » Toi : « Qu'est-ce que j'ai laissé passer ? »"
  - situation: "Chez les voisins"
    text: "« Vous faites du bruit sans arrêt. » Toi : « C'est surtout à quelles heures ? »"
  - situation: "Au travail"
    text: "« Ton travail n'est pas propre. » Toi : « Quelle partie tu voudrais que je reprenne ? »"
trap:
  question: "Ta colocataire soupire : « Tu laisses toujours tout traîner. » Quelle réponse demande une précision ?"
  options:
    - "« Ah oui ? Vas-y, prouve-le. »"
    - "« Pourquoi tu dis ça, au juste ? »"
    - "« Qu'est-ce qui te gêne le plus, là ? »"
  answer: 2
  explanation: "« Prouve-le » lance un défi. « Pourquoi tu dis ça ? » pousse l'autre à se justifier. Une question sur les faits l'aide à préciser."
recognize:
  - question: "Quelle réponse demande une précision ?"
    quote: "« Tu as vraiment été bizarre à la soirée. »"
    options:
      - "« Tu veux parler de quel moment ? »"
      - "« Pas du tout, j'étais comme d'habitude. »"
      - "« Et toi, tu t'es vu ? »"
    answer: 0
    explanation: "La question cherche le fait derrière le jugement. Les deux autres réponses nient ou renvoient l'attaque."
  - question: "Que fait la réponse ?"
    quote: "Ton père : « On ne peut pas compter sur toi. » Toi : « Tu penses à quel jour ? »"
    options:
      - "Elle reconnaît un tort puis avance un argument."
      - "Elle demande un fait précis à la place du jugement."
      - "Elle redit le reproche avec d'autres mots."
    answer: 1
    explanation: "Le reproche porte sur toi en général. La question le ramène à un jour, dont on peut parler."
  - question: "Laquelle est la plus neutre ?"
    quote: "Une amie : « Tu t'en fiches, de mes histoires. »"
    options:
      - "« Et les miennes, tu les écoutes ? »"
      - "« Tu penses à quelle histoire ? »"
      - "« Tu as des preuves de ce que tu avances ? »"
    answer: 1
    explanation: "Une bonne question de précision est ouverte et sans pointe. La première contre-attaque, la troisième met l'autre au défi."
applyLines:
  - speaker: "Ta mère, à table"
    line: "Tu fais n'importe quoi avec ton argent."
    register: informel
  - speaker: "Un ami, après le match"
    line: "Franchement, tu joues perso, comme toujours."
    register: informel
  - speaker: "La personne avec qui tu vis, en rangeant"
    line: "Ici, il n'y a que moi qui fais attention à quelque chose."
    register: informel
  - speaker: "Un collègue, dans le couloir"
    line: "Ta façon de faire pose problème à l'équipe."
    register: pro-diplomatique
situations:
  - situation: "En famille"
    speaker: "Ta sœur, au téléphone"
    line: "Tu n'es pas là quand on a besoin de toi."
    register: informel
  - situation: "Entre amis"
    speaker: "Un ami, par message"
    line: "Tout le monde trouve que tu as changé."
    register: informel
  - situation: "En couple"
    speaker: "La personne avec qui tu vis, au réveil"
    line: "Ça ne va pas du tout, nous deux, en ce moment."
    register: informel
  - situation: "Chez les voisins"
    speaker: "Ton voisin, dans la cour"
    line: "Avec vous, l'immeuble n'est plus vivable."
    register: pro-diplomatique
  - situation: "Dans un magasin"
    speaker: "Un client dans la file, derrière toi"
    line: "Il y a des gens qui ne respectent rien."
    register: pro-diplomatique
  - situation: "Au travail"
    speaker: "Ta responsable, en fin de journée"
    line: "Ce que tu m'as rendu ne va pas."
    register: pro-assertif
challengeLines:
  - speaker: "Ton frère"
    line: "Tu compliques tout, à chaque fois."
    register: informel
  - speaker: "Une amie, en organisant un week-end"
    line: "Avec toi, on ne peut rien prévoir."
    register: informel
  - speaker: "Ta voisine, sur le palier"
    line: "Vos invités se comportent très mal."
    register: pro-diplomatique
  - speaker: "Un collègue, en réunion"
    line: "Ton plan ne tient pas debout."
    register: pro-assertif
---
