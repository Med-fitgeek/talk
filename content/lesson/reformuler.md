---
id: lesson.reformuler
kind: lesson
module: repartie
level: 1
version: 1
status: validated
validatedBy: agent
validatedAt: 2026-12-25
sources: [redaction-interne]
target: technique.reformuler
idea: "Avant de répondre, tu redis avec tes mots ce que l'autre vient de dire. Tu gagnes quelques secondes, et l'autre voit que tu l'as écouté."
illustration:
  from: "« Tu n'es jamais là ! »"
  to: "On ne se voit pas assez"
  sentence: "Tu trouves qu'on se voit trop peu, c'est ça ?"
examples:
  - situation: "En famille"
    text: "« Tu ne viens plus le dimanche. » Toi : « Ça te manque qu'on mange ensemble ? »"
  - situation: "Entre amis"
    text: "« C'est toujours toi qui choisis le restaurant. » Toi : « Tu aurais bien aimé avoir ton mot à dire ? »"
  - situation: "En couple"
    text: "« Je fais tout ici et personne ne le voit. » Toi : « Tu as l'impression de porter la maison sans un merci ? »"
  - situation: "Chez les voisins"
    text: "« Votre musique, ça devient n'importe quoi. » Toi : « Le bruit vous dérange, c'est bien ça ? »"
  - situation: "Au travail"
    text: "« Ton fichier, personne n'y comprend rien. » Toi : « Vous êtes plusieurs à vous y perdre, c'est ça ? »"
trap:
  question: "Ton ami lâche : « Tu es toujours en retard. » Quelle réponse reformule ?"
  options:
    - "« Ah oui, TOUJOURS en retard, évidemment. »"
    - "« Toujours ? Vas-y, donne-moi une date. »"
    - "« Tu en as assez de m'attendre, c'est ça ? »"
  answer: 2
  explanation: "Répéter ses mots avec ironie, c'est te moquer. Exiger une date sur ce ton, c'est le défier. Reformuler, c'est redire le fond avec tes mots, sans le durcir."
recognize:
  - question: "Quelle réponse reformule ?"
    quote: "« Tu n'as même pas regardé mes photos de vacances. »"
    options:
      - "« Mais si, elles sont très bien. »"
      - "« Tu aurais aimé qu'on les regarde ensemble ? »"
      - "« Et toi, tu as regardé les miennes ? »"
    answer: 1
    explanation: "Tu dis ce que tu comprends de son reproche, et l'autre peut confirmer. Les deux autres réponses se défendent ou contre-attaquent."
  - question: "Que fait la réponse ?"
    quote: "Ta sœur : « C'est toujours moi qui pense aux cadeaux. » Toi : « Tu voudrais qu'on se partage ça ? »"
    options:
      - "Elle redit à sa manière ce que ta sœur attend."
      - "Elle lui demande de citer des exemples."
      - "Elle reconnaît un tort, puis avance un argument."
    answer: 0
    explanation: "Sous la plainte, il y a une demande. Tu la redis, et vous pouvez en parler."
  - question: "Laquelle garde le fond sans le durcir ?"
    quote: "Ton voisin : « Vos cartons traînent dans le couloir depuis des jours. »"
    options:
      - "« Vous voulez que je vide tout mon appartement, c'est ça ? »"
      - "« Quels cartons ? »"
      - "« Les cartons vous gênent pour passer, c'est ça ? »"
    answer: 2
    explanation: "La première caricature ses mots, la deuxième fait comme si de rien n'était."
applyLines:
  - speaker: "Ta mère, au téléphone"
    line: "Tu m'appelles seulement quand tu as besoin de quelque chose."
    register: informel
  - speaker: "Un ami, à la sortie du cinéma"
    line: "Tu as passé la séance sur ton téléphone, j'aurais mieux fait d'y aller sans toi."
    register: informel
  - speaker: "Ta colocataire, devant l'évier"
    line: "La vaisselle, c'est pour moi, comme d'habitude ?"
    register: informel
  - speaker: "Un collègue, après une réunion"
    line: "Franchement, avec ces réunions, on n'avance jamais."
    register: pro-diplomatique
situations:
  - situation: "En famille"
    speaker: "Ton père, pendant le repas"
    line: "Avec ton nouveau travail, on ne sait plus rien de ta vie."
    register: informel
  - situation: "Entre amis"
    speaker: "Une amie, par message vocal"
    line: "Tu annules encore ? Je commence à croire que ça ne t'intéresse pas de me voir."
    register: informel
  - situation: "En couple"
    speaker: "La personne avec qui tu vis, un soir"
    line: "Quand je te parle, tu regardes ton écran."
    register: informel
  - situation: "Chez les voisins"
    speaker: "Ta voisine, sur le palier"
    line: "Votre chien aboie toute la journée, ça ne peut plus durer."
    register: pro-diplomatique
  - situation: "Dans un magasin"
    speaker: "La vendeuse, à la caisse"
    line: "Sans ticket, je ne peux rien faire, et ce n'est pas moi qui fais les règles."
    register: pro-diplomatique
  - situation: "Au travail"
    speaker: "Ton responsable, en passant"
    line: "Il va falloir être plus réactif, les gens attendent après toi."
    register: pro-assertif
challengeLines:
  - speaker: "Ton frère"
    line: "Tu fais toujours comme si tu savais mieux que tout le monde."
    register: informel
  - speaker: "Une amie, à ton anniversaire"
    line: "Tu n'as même pas remarqué que j'ai traversé toute la ville pour venir."
    register: informel
  - speaker: "Ton propriétaire"
    line: "Avec vous, c'est un problème nouveau chaque semaine."
    register: pro-assertif
  - speaker: "Un ami, au sport"
    line: "Depuis que tu as quelqu'un dans ta vie, on n'existe plus."
    register: informel
---
