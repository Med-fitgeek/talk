---
id: lesson.disque-raye
kind: lesson
module: repartie
level: 2
version: 1
status: validated
validatedBy: agent
validatedAt: 2026-12-25
sources: [redaction-interne]
target: technique.disque-raye
idea: "Tu as dit non et l'autre insiste. Tu redis calmement la même position, presque avec les mêmes mots, sans ajouter de nouvelle raison."
illustration:
  from: "« Même pas une petite heure ? »"
  to: "La même fin de phrase"
  sentence: "Je comprends, et ce soir je reste chez moi."
examples:
  - situation: "En famille"
    text: "« Tu peux bien rester dormir, le lit est fait ! » Toi : « C'est gentil, et je rentre ce soir. »"
  - situation: "Entre amis"
    text: "« Allez, un dernier verre, tu ne vas pas partir maintenant ! » Toi : « J'ai passé une bonne soirée, et j'y vais. »"
  - situation: "Au travail"
    text: "« Tu peux bien prendre mon samedi, juste cette fois ? » Toi : « Je vois que ça t'embête, et samedi je ne peux pas. »"
  - situation: "Chez les voisins"
    text: "« Mais c'est l'affaire d'un mois, votre place de parking ! » Toi : « Je comprends, et j'ai besoin de ma place. »"
  - situation: "Dans un magasin"
    text: "« Avec la garantie en plus, vous êtes sûr de ne pas la vouloir ? » Toi : « Merci, je prends seulement la machine. »"
trap:
  question: "Ton frère insiste pour emprunter ta voiture, après un premier non. Quelle réponse est un disque rayé ?"
  options:
    - "« Je sais que ça t'arrange, mais j'ai aussi des courses à faire. »"
    - "« Je sais que ça t'arrange, et ce week-end je garde la voiture. »"
    - "« Bon, on verra ça samedi, je ne te promets rien. »"
  answer: 1
  explanation: "De nouvelles raisons ouvrent de nouveaux débats, et « on verra » laisse la porte ouverte. Le disque rayé redit la position, point."
recognize:
  - question: "Tu as répondu « Je ne prête pas mon appareil photo. » Quelle suite est un disque rayé ?"
    quote: "« Même pour un seul après-midi ? »"
    options:
      - "« Je comprends, et mon appareil, je ne le prête pas. »"
      - "« Je comprends, mais il est fragile et il m'a coûté cher. »"
      - "« Qu'est-ce que tu voulais photographier ? »"
    answer: 0
    explanation: "La position revient presque mot pour mot. Les autres suites argumentent ou changent de sujet."
  - question: "Pourquoi cette réponse tient-elle ?"
    quote: "Ton amie : « Mais tout le monde vient ! » Toi : « J'imagine que ce sera bien, et moi je ne viens pas. »"
    options:
      - "Elle accorde un point pour ouvrir une négociation."
      - "Elle écoute sans rien donner de neuf à contester."
      - "Elle adoucit le refus en laissant une porte ouverte."
    answer: 1
    explanation: "Une courte marque d'écoute, puis le même refus : il n'y a rien de neuf à contester."
  - question: "Quand faut-il arrêter de répéter ?"
    options:
      - "Quand l'autre paraît vraiment très déçu."
      - "Quand l'autre insiste pour la troisième fois."
      - "Quand un fait nouveau change la situation."
    answer: 2
    explanation: "Un fait nouveau mérite d'être examiné. Répéter quand même devient de l'entêtement."
applyLines:
  - speaker: "Un ami ; tu lui as déjà répondu « Ce soir, je ne sors pas. »"
    line: "Allez, juste une heure, je passe te chercher !"
    register: informel
  - speaker: "Ta mère ; tu lui as déjà répondu « Dimanche, je ne peux pas venir. »"
    line: "Même pas pour le dessert ?"
    register: informel
  - speaker: "Un collègue ; tu lui as déjà répondu « Je ne peux pas reprendre ton dossier. »"
    line: "Il n'y a que trois pages, ça te prendra dix minutes."
    register: pro-diplomatique
  - speaker: "Un démarcheur ; tu lui as déjà répondu « Je ne souscris rien à la porte. »"
    line: "Mais c'est une offre qui s'arrête ce soir !"
    register: pro-assertif
situations:
  - situation: "En famille"
    speaker: "Ton père ; tu lui as déjà répondu « Cet été, je pars avec des amis. »"
    line: "Ta grand-mère va être tellement triste."
    register: informel
  - situation: "Entre amis"
    speaker: "Une amie ; tu lui as déjà répondu « Je ne prête pas d'argent. »"
    line: "Tu sais bien que je te rembourse toujours."
    register: informel
  - situation: "En couple"
    speaker: "La personne avec qui tu vis ; tu lui as déjà répondu « Je ne veux pas de chien pour l'instant. »"
    line: "Regarde sa photo, tu ne peux pas dire non à ça."
    register: informel
  - situation: "Chez les voisins"
    speaker: "Ton voisin ; tu lui as déjà répondu « Je ne garde pas de colis cette semaine. »"
    line: "C'est un tout petit paquet, pourtant."
    register: pro-diplomatique
  - situation: "Dans un magasin"
    speaker: "Un vendeur ; tu lui as déjà répondu « Je ne veux pas de carte de fidélité. »"
    line: "Elle est gratuite, vous n'avez rien à perdre."
    register: pro-diplomatique
  - situation: "Au travail"
    speaker: "Ton responsable ; tu lui as déjà répondu « Vendredi soir, je ne peux pas rester. »"
    line: "Je ne te demande que deux petites heures."
    register: pro-assertif
challengeLines:
  - speaker: "Ton frère ; tu lui as déjà répondu « Je ne t'avance pas la somme. »"
    line: "Tu préfères me laisser dans la galère ?"
    register: informel
  - speaker: "Une amie ; tu lui as déjà répondu « Je ne chanterai pas. »"
    line: "Même une seule chanson, pour moi ?"
    register: informel
  - speaker: "Un client ; tu lui as déjà répondu « La remise n'est pas possible. »"
    line: "Vos concurrents, eux, la font sans discuter."
    register: pro-assertif
  - speaker: "Un collègue ; tu lui as déjà répondu « Je ne signerai pas à ta place. »"
    line: "Personne ne le saura, c'est une formalité."
    register: pro-diplomatique
---
