---
id: lesson.pont-vers-son-message
kind: lesson
module: repartie
level: 2
version: 1
status: validated
validatedBy: agent
validatedAt: 2026-12-25
sources: [redaction-interne]
target: technique.pont-vers-son-message
idea: "Tu réponds en quelques mots à la question, puis une phrase de liaison t'amène au point que tu veux faire retenir."
illustration:
  from: "« Il est loin, ton nouvel appartement, non ? »"
  to: "Une réponse, un pont, ton message"
  sentence: "Un peu, oui. Et justement, il y a une chambre pour toi quand tu viens."
examples:
  - situation: "En famille"
    text: "« Tu gagnes combien, maintenant ? » Toi : « De quoi vivre. Et ce qui me plaît surtout, c'est que j'apprends chaque semaine. »"
  - situation: "Entre amis"
    text: "« Il coûte cher, ce gîte, non ? » Toi : « Un peu plus, oui. Et justement, on y tient tous sous le même toit. »"
  - situation: "Au travail"
    text: "« Pourquoi la démo d'hier a planté ? » Toi : « Un réglage oublié. Il est corrigé, et ce qui compte, c'est que les pilotes peuvent commencer lundi. »"
  - situation: "En couple"
    text: "« Tu as encore regardé des annonces ? » Toi : « Quelques-unes. C'est que je voudrais qu'on parle de la date du déménagement. »"
  - situation: "Chez les voisins"
    text: "« C'est vous, l'échelle dans la cour ? » Toi : « Oui, je la rentre ce soir. Et à ce propos, la gouttière commune déborde. »"
trap:
  question: "Un ami demande : « C'est toi qui organises encore la randonnée ? » Tu veux des volontaires. Quelle réponse fait un pont ?"
  options:
    - "« Ce qui compte vraiment, c'est qu'on soit nombreux à aider. »"
    - "« Oui, c'est moi. J'ai choisi le sentier du lac, douze kilomètres. »"
    - "« Oui, c'est moi. Et justement, il me manque deux personnes pour conduire. »"
  answer: 2
  explanation: "La première saute la question : cela sonne comme de la langue de bois. La deuxième répond et s'arrête là. Le pont fait les deux puis mène à ton message."
recognize:
  - question: "Tu veux fixer une date de visite. Quelle réponse fait un pont ?"
    quote: "« Il paraît que tu as repeint le salon ? »"
    options:
      - "« En vert, oui. D'ailleurs, viens le voir : samedi, ça t'irait ? »"
      - "« En vert, oui. J'ai mis deux couches et un week-end entier. »"
      - "« Viens samedi, on a tellement de choses à se raconter. »"
    answer: 0
    explanation: "Une réponse courte, « d'ailleurs », puis la date. Les autres s'attardent sur la question ou l'ignorent."
  - question: "Quel est le pont dans cette réponse ?"
    quote: "Ta responsable : « Le rapport fait combien de pages ? » Toi : « Huit. Et ce qu'il faut en retenir, c'est qu'il nous manque un relecteur. »"
    options:
      - "« Huit. »"
      - "« Et ce qu'il faut en retenir, c'est que »"
      - "« il nous manque un relecteur »"
    answer: 1
    explanation: "Le pont relie la réponse au message. Sans lui, la seconde phrase tombe de nulle part."
  - question: "Quand vaut-il mieux ne pas faire de pont ?"
    options:
      - "Quand tu as un point précis à faire passer."
      - "Quand la question porte sur un détail."
      - "Quand la question est le vrai souci de l'autre."
    answer: 2
    explanation: "Si l'autre s'inquiète vraiment, passer à ton sujet se voit et agace."
applyLines:
  - speaker: "Ton père ; tu veux qu'il vienne voir ton spectacle vendredi"
    line: "Tu fais toujours du théâtre, toi ?"
    register: informel
  - speaker: "Une amie ; tu veux que le groupe réserve cette semaine"
    line: "C'est au bord de la mer, ta maison de vacances ?"
    register: informel
  - speaker: "La personne avec qui tu vis ; tu veux qu'on partage les tâches"
    line: "Tu as passé l'aspirateur ce matin ?"
    register: informel
  - speaker: "Un collègue ; tu veux une décision sur le budget"
    line: "Elle a duré longtemps, ta réunion d'hier ?"
    register: pro-diplomatique
situations:
  - situation: "En famille"
    speaker: "Ta tante, au repas ; tu veux de l'aide pour ton déménagement"
    line: "Alors, toujours en ville ?"
    register: informel
  - situation: "Entre amis"
    speaker: "Un ami ; tu veux qu'il s'inscrive au cours avec toi"
    line: "Tu n'as pas mal partout après ton sport ?"
    register: informel
  - situation: "En couple"
    speaker: "La personne avec qui tu vis ; tu veux qu'on choisisse les congés"
    line: "C'était comment, le boulot ?"
    register: informel
  - situation: "Chez les voisins"
    speaker: "Ta voisine ; tu veux qu'elle signe pour faire réparer l'entrée"
    line: "Vous avez vu qu'il pleut encore ?"
    register: pro-diplomatique
  - situation: "Dans un magasin"
    speaker: "Un vendeur ; tu veux savoir si l'article peut être réparé"
    line: "Vous l'avez acheté chez nous, ce grille-pain ?"
    register: pro-diplomatique
  - situation: "Au travail"
    speaker: "Ton responsable ; tu veux un jour de télétravail"
    line: "Vous avez fini de classer les dossiers ?"
    register: pro-assertif
challengeLines:
  - speaker: "Ton frère ; tu veux qu'il participe au cadeau commun"
    line: "Tu as vu le match hier ?"
    register: informel
  - speaker: "Une amie ; tu veux qu'elle te rende ton livre"
    line: "Tu lis quoi en ce moment ?"
    register: informel
  - speaker: "Un client ; tu veux fixer un essai la semaine prochaine"
    line: "Vous existez depuis combien de temps, au juste ?"
    register: pro-assertif
  - speaker: "Un collègue ; tu veux qu'on reporte la mise en ligne"
    line: "Tu as eu mon message sur la couleur du bouton ?"
    register: pro-diplomatique
---
