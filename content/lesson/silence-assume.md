---
id: lesson.silence-assume
kind: lesson
module: repartie
level: 1
version: 1
status: validated
validatedBy: agent
validatedAt: 2026-12-25
sources: [redaction-interne]
target: technique.silence-assume
idea: "Avant de répondre, tu laisses passer deux ou trois secondes, le regard posé. Tu ne réagis pas à chaud, puis tu dis une phrase nette. À l'écrit, commence ta réponse par « (pause) »."
illustration:
  from: "« Alors, c'est oui ou c'est non ? Tout de suite. »"
  to: "Deux secondes à toi"
  sentence: "(pause) Tu auras ma réponse ce soir."
examples:
  - situation: "En famille"
    text: "« Tu pourrais faire un effort, pour une fois. » Toi : « (pause) Dis-moi lequel, je t'écoute. »"
  - situation: "Entre amis"
    text: "« Prête-moi ta voiture tout le mois. » Toi : « (pause) Tout le mois, non. Samedi, oui. »"
  - situation: "En couple"
    text: "« De toute façon, tu t'en moques. » Toi : « (pause) Non. Ça compte pour moi. »"
  - situation: "Dans un magasin"
    text: "« Vous êtes là pour servir ou pour regarder ? » Toi : « (pause) Pour servir. Qu'est-ce qu'il vous faut ? »"
  - situation: "Au travail"
    text: "« Finis-moi ça ce soir, je me fiche de comment. » Toi : « (pause) Ce soir, tu auras la première partie. »"
trap:
  question: "Un ami lance : « Avoue, tu as raté ta vie. » Qu'est-ce qu'un silence assumé ?"
  options:
    - "Ne rien répondre et regarder ailleurs jusqu'à la fin du repas."
    - "Deux secondes, le regard posé, puis : « Je ne crois pas, non. »"
    - "Un long « euh... » pendant que tu cherches une réplique."
  answer: 1
  explanation: "Le silence prépare la réponse, il ne la remplace pas. Trop long ou rempli d'hésitations, il devient un malaise."
recognize:
  - question: "Quelle réponse emploie le silence assumé ?"
    quote: "« Tu me dois bien ça, non ? »"
    options:
      - "« (pause) Je t'aide volontiers, mais pas ce week-end. »"
      - "« Ah non, sûrement pas, je ne te dois rien ! »"
      - "« (pause) Euh, enfin, je ne sais pas, peut-être... »"
    answer: 0
    explanation: "La pause évite la réplique à chaud, et la réponse qui suit est claire. Une pause suivie d'hésitations ne suffit pas."
  - question: "Que fait la pause ici ?"
    quote: "Ta mère : « Tu viens à Noël, et tu dors ici une semaine. » Toi : « (pause) Je viens le 24, et je repars le 26. »"
    options:
      - "Elle fait répéter la demande par ta mère."
      - "Elle te laisse choisir une réponse nette au lieu d'un oui précipité."
      - "Elle montre que tu refuses de répondre."
    answer: 1
    explanation: "Après une demande pressante, deux secondes suffisent pour dire exactement ce que tu acceptes."
  - question: "Dans quel cas la pause ne sert à rien ?"
    options:
      - "On te provoque pour te voir réagir."
      - "On te demande l'impossible."
      - "On te demande l'heure qu'il est."
    answer: 2
    explanation: "La pause répond à une pression. Devant une question simple, elle ressemble à un blanc."
applyLines:
  - speaker: "Ton oncle, à un mariage"
    line: "Toujours en location ? Il serait temps de devenir adulte."
    register: informel
  - speaker: "Une amie, au café"
    line: "Tu vas mettre cette veste, sérieusement ?"
    register: informel
  - speaker: "La personne avec qui tu vis, sur le départ"
    line: "Choisis : c'est tes amis ou moi, ce soir."
    register: informel
  - speaker: "Un collègue, devant les autres"
    line: "Tu as vraiment fait des études pour écrire ça ?"
    register: pro-diplomatique
situations:
  - situation: "En famille"
    speaker: "Ton frère, au sujet d'un héritage de livres"
    line: "Je prends tout, ça ne te dérange pas."
    register: informel
  - situation: "Entre amis"
    speaker: "Un ami, qui organise un voyage"
    line: "Tu avances l'argent pour tout le monde, d'accord ?"
    register: informel
  - situation: "En couple"
    speaker: "La personne avec qui tu vis, en pleine dispute"
    line: "Vas-y, dis-le que je t'énerve."
    register: informel
  - situation: "Chez les voisins"
    speaker: "Ton voisin, à ta porte"
    line: "Vous allez me déplacer cette voiture immédiatement."
    register: pro-diplomatique
  - situation: "Dans un magasin"
    speaker: "Une cliente, à ton comptoir"
    line: "Je veux le remboursement et un cadeau en plus."
    register: pro-diplomatique
  - situation: "Au travail"
    speaker: "Ton responsable, à la dernière minute"
    line: "Tu travailleras samedi, je compte sur toi."
    register: pro-assertif
challengeLines:
  - speaker: "Une amie, devant du monde"
    line: "Raconte-leur comment tu t'es ridiculisé hier."
    register: informel
  - speaker: "Ton frère"
    line: "Tu n'as jamais rien fini de ta vie."
    register: informel
  - speaker: "Ton propriétaire"
    line: "Le loyer augmente, vous signez maintenant."
    register: pro-diplomatique
  - speaker: "Un client, en négociation"
    line: "C'est moitié prix, ou je m'en vais."
    register: pro-assertif
---
