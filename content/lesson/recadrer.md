---
id: lesson.recadrer
kind: lesson
module: repartie
level: 2
version: 1
status: validated
validatedBy: agent
validatedAt: 2026-12-25
sources: [redaction-interne]
target: technique.recadrer
idea: "Tu gardes le fait, mais tu changes le critère pour le juger : ce qui passait pour une perte peut se lire comme un gain."
illustration:
  from: "« Cuisiner le dimanche, ça te prend deux heures ! »"
  to: "Des heures perdues, ou gagnées ?"
  sentence: "C'est surtout cinq soirs de la semaine où je n'ai rien à préparer."
examples:
  - situation: "En famille"
    text: "« Tu habites à l'autre bout de la ville, quelle idée ! » Toi : « La question, c'est surtout où je dors bien, et là-bas je dors. »"
  - situation: "Entre amis"
    text: "« Ton train met deux fois plus de temps que l'avion. » Toi : « Ce sont surtout cinq heures pour lire, au lieu de files d'attente. »"
  - situation: "Au travail"
    text: "« Relire à deux, ça double le temps. » Toi : « Regarde plutôt le temps qu'on passe à corriger après coup. »"
  - situation: "En couple"
    text: "« On n'a rien fait ce week-end. » Toi : « On a surtout récupéré, et on en avait besoin. »"
  - situation: "Chez les voisins"
    text: "« Ces travaux, ce sont des mois de poussière. » Toi : « Voyez-les comme dix hivers sans fuite dans l'escalier. »"
trap:
  question: "Ta sœur lance : « Ton vélo, c'est quarante minutes par jour de perdues. » Quelle réponse recadre ?"
  options:
    - "« Trente-cinq, pas quarante, et le bus est à peine plus rapide. »"
    - "« Ce sont mes quarante minutes de sport, sans abonnement à la salle. »"
    - "« Qu'est-ce qui te fait dire que je perds du temps ? »"
  answer: 1
  explanation: "Discuter les minutes laisse le critère en place, et la question ne change pas encore l'angle. Recadrer fait juger le même trajet autrement."
recognize:
  - question: "Quelle réponse recadre ?"
    quote: "« Encore une soirée chez toi ? On ne sort jamais. »"
    options:
      - "« On est sortis jeudi, et aussi le mois dernier. »"
      - "« Ici, on peut enfin se parler sans crier. »"
      - "« Tu aurais envie d'aller où ? »"
    answer: 1
    explanation: "Le critère passe de sortir à se retrouver. Les autres réponses contestent le fait ou demandent une précision."
  - question: "Quel critère la réponse propose-t-elle ?"
    quote: "Ton père : « Ce canapé d'occasion a déjà servi. » Toi : « Il a surtout déjà prouvé qu'il tient. »"
    options:
      - "Le prix au lieu de l'état"
      - "La propreté au lieu du confort"
      - "La solidité au lieu de la nouveauté"
    answer: 2
    explanation: "L'usage passé, qui était un défaut, devient une preuve."
  - question: "Quand faut-il éviter de recadrer ?"
    options:
      - "Quand la question est juste et attend une réponse directe."
      - "Quand le cadre posé ne laisse que de mauvaises réponses."
      - "Quand la discussion tourne autour d'un détail."
    answer: 0
    explanation: "Changer d'angle devant une question juste passe pour une esquive."
applyLines:
  - speaker: "Ta mère, au téléphone"
    line: "Tu as quitté un bon poste pour gagner moins !"
    register: informel
  - speaker: "Un ami, devant ton écran éteint"
    line: "Une semaine sans série, mais quel ennui."
    register: informel
  - speaker: "La personne avec qui tu vis, devant la facture"
    line: "Ce lave-vaisselle nous coûte une fortune."
    register: informel
  - speaker: "Un collègue, avant un point d'équipe"
    line: "Encore une réunion pour préparer la démo ? Quelle perte de temps."
    register: pro-diplomatique
situations:
  - situation: "En famille"
    speaker: "Ton frère, à propos de ton studio"
    line: "C'est minuscule, chez toi."
    register: informel
  - situation: "Entre amis"
    speaker: "Une amie, au sujet de ton soir de cours"
    line: "Tu sacrifies tous tes mardis pour de la poterie ?"
    register: informel
  - situation: "En couple"
    speaker: "La personne avec qui tu vis, devant le programme"
    line: "Aller voir mes parents, c'est un week-end de foutu."
    register: informel
  - situation: "Chez les voisins"
    speaker: "Ton voisin, à propos du composteur commun"
    line: "Ce bac, ça va surtout faire du travail en plus."
    register: pro-diplomatique
  - situation: "Dans un magasin"
    speaker: "Un acheteur, à ta brocante"
    line: "Elle est tout éraflée, votre table."
    register: pro-diplomatique
  - situation: "Au travail"
    speaker: "Ton responsable, en point d'équipe"
    line: "Former le nouveau va te ralentir pendant un mois."
    register: pro-assertif
challengeLines:
  - speaker: "Un ami, devant le menu"
    line: "Prendre le plat du jour, c'est manquer d'imagination."
    register: informel
  - speaker: "Ta sœur, avant les vacances"
    line: "Retourner au même endroit, c'est d'un ennui."
    register: informel
  - speaker: "Un client, au téléphone"
    line: "Votre installation nous immobilise une journée entière."
    register: pro-assertif
  - speaker: "Un collègue, devant le planning"
    line: "Ranger la documentation, ce n'est pas du vrai travail."
    register: pro-diplomatique
---
