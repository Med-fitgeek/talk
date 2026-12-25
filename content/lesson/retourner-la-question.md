---
id: lesson.retourner-la-question
kind: lesson
module: repartie
level: 1
version: 1
status: validated
validatedBy: agent
validatedAt: 2026-12-25
sources: [redaction-interne]
target: technique.retourner-la-question
idea: "Face à une question piège ou à une garantie impossible, tu demandes d'abord à l'autre ce qu'il attend. Tu réponds ensuite, à une question devenue claire."
illustration:
  from: "« Tu me promets que ça va bien se passer ? »"
  to: "Bien se passer, c'est quoi ?"
  sentence: "Qu'est-ce qui te rassurerait, concrètement ? Je te dis après ce que je peux promettre."
examples:
  - situation: "En famille"
    text: "« Tu comptes rester célibataire toute ta vie ? » Toi : « Qu'est-ce qui t'inquiète là-dedans ? Je te réponds après. »"
  - situation: "Entre amis"
    text: "« Tu préfères ton nouveau groupe à nous, non ? » Toi : « Qu'est-ce qui te manque avec nous ? Dis-moi, et on en parle. »"
  - situation: "En couple"
    text: "« Tu peux me jurer qu'on ne se disputera plus ? » Toi : « Qu'est-ce que tu voudrais qu'on fasse autrement ? Je verrai ce que je peux te promettre. »"
  - situation: "Dans un magasin"
    text: "« Vous croyez vraiment que je vais payer ce prix ? » Toi : « Quel prix vous paraîtrait juste ? Je vous dirai si je peux m'en approcher. »"
  - situation: "Au travail"
    text: "« Tu es sûr que ça marchera du premier coup ? » Toi : « Qu'est-ce qui doit marcher en priorité ? Je te dis ensuite où on en est. »"
trap:
  question: "Ton ami demande : « Tu peux me garantir que la soirée sera réussie ? » Quelle réponse retourne la question ?"
  options:
    - "« Une soirée réussie, pour toi, c'est quoi ? Je te dis après ce que je peux faire. »"
    - "« Et toi, tu peux garantir quelque chose ? »"
    - "« Pourquoi cette question ? Tu n'as qu'à l'organiser. »"
  answer: 0
  explanation: "Retourner la question n'est pas la renvoyer comme une gifle. Tu demandes ce que l'autre attend, et tu annonces ta réponse."
recognize:
  - question: "Quelle réponse retourne la question ?"
    quote: "« Tu crois vraiment que tu sais cuisiner ? »"
    options:
      - "« Oui, très bien, même. »"
      - "« Tu as envie de manger quoi ? Je te montrerai ce que je sais faire. »"
      - "« Et toi, tu sais cuisiner, peut-être ? »"
    answer: 1
    explanation: "Tu ne te vantes pas et tu ne renvoies pas de pique : l'autre précise son attente, puis tu réponds."
  - question: "Que fait la réponse ?"
    quote: "Ton voisin : « Qu'est-ce qui me prouve que vous ferez moins de bruit ? » Toi : « Qu'est-ce qui vous suffirait comme preuve ? On peut essayer une semaine. »"
    options:
      - "Elle refuse de répondre."
      - "Elle reconnaît un tort puis contre."
      - "Elle demande à l'autre son critère, puis propose."
    answer: 2
    explanation: "La preuve demandée n'existe pas encore. En demandant son critère, tu rends la demande possible."
  - question: "Dans quel cas vaut-il mieux répondre directement ?"
    options:
      - "Une amie te demande sincèrement à quelle heure tu arrives."
      - "Ton oncle te demande pourquoi tu n'as toujours pas réussi ta vie."
      - "Un client exige la promesse qu'il n'y aura jamais de panne."
    answer: 0
    explanation: "La question est sincère et tu connais la réponse : la retourner paraîtrait évasif."
applyLines:
  - speaker: "Ton oncle, à un repas de famille"
    line: "Alors, ton métier, ça sert vraiment à quelque chose ?"
    register: informel
  - speaker: "Une amie, avant des vacances"
    line: "Tu me garantis qu'on ne va pas s'ennuyer ?"
    register: informel
  - speaker: "La personne avec qui tu vis, le soir"
    line: "Qu'est-ce qui me dit que tu vas vraiment t'en occuper ?"
    register: informel
  - speaker: "Une nouvelle cliente, au téléphone"
    line: "Qu'est-ce qui vous rend si sûr que votre offre me conviendra ?"
    register: pro-assertif
situations:
  - situation: "En famille"
    speaker: "Ta mère, au sujet de ton déménagement"
    line: "Tu es sûr de ne rien regretter ?"
    register: informel
  - situation: "Entre amis"
    speaker: "Un ami, à qui tu conseilles un film"
    line: "Tu jures que je ne perdrai pas ma soirée ?"
    register: informel
  - situation: "En couple"
    speaker: "La personne avec qui tu vis, avant un choix"
    line: "Tu peux me promettre qu'on sera heureux là-bas ?"
    register: informel
  - situation: "Chez les voisins"
    speaker: "Ta voisine, à propos de ses plantes"
    line: "Vous me garantissez qu'elles survivront pendant mon absence ?"
    register: pro-diplomatique
  - situation: "Dans un magasin"
    speaker: "Un client, dans ta boutique d'occasion"
    line: "Qui me dit que ça fonctionne encore ?"
    register: pro-diplomatique
  - situation: "Au travail"
    speaker: "Ton responsable, devant l'équipe"
    line: "Tu t'engages à ce qu'il n'y ait aucun retard ?"
    register: pro-assertif
challengeLines:
  - speaker: "Ton frère"
    line: "Tu te crois plus malin que moi, c'est ça ?"
    register: informel
  - speaker: "Une amie, à table"
    line: "Entre elle et moi, tu choisis qui ?"
    register: informel
  - speaker: "Un propriétaire, à la visite"
    line: "Qu'est-ce qui me prouve que vous paierez à l'heure ?"
    register: pro-diplomatique
  - speaker: "Un client, en rendez-vous"
    line: "Vous pouvez me jurer que je ne le regretterai pas ?"
    register: pro-assertif
---
