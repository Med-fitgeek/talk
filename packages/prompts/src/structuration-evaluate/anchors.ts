import type { AnswerMode } from "@talk/shared";

// Graded reference answers for structuration-evaluate (prompts.md, "Tests"), all fictional.
// - calibration: shown in the prompt as examples. Graded by agent consensus, by the user's decision
//   (content-validation.md, section 5): no human reference for this rubric beyond the audits.
// - test: kept out of the prompt, graded by blind double grading; the anchor test compares.
// Every spoken answer stays within the time aimed at, so that no anchor grade depends on the app's
// time cap: concision grades the length of what is said.

export interface StructurationGrades {
  cadre: number;
  clarte: number;
  appuis: number;
  concision: number;
  enchainements: number;
}

export interface StructurationAnchor {
  id: string;
  use: "calibration" | "test";
  gradedBy: "user" | "agent-consensus" | "claude-proposal" | "awaiting-user" | "awaiting-consensus";
  /** Day of the consensus grading (YYYY-MM-DD): it defines the audit batch (pnpm content:audit). */
  gradedAt?: string;
  topicId: string;
  answerMode: AnswerMode;
  durationMs: number;
  targetMs: number;
  answer: string;
  /** Absent while the anchor waits for its grades. */
  grades?: StructurationGrades;
}

export const STRUCTURATION_ANCHORS: StructurationAnchor[] = [
  {
    id: "prep-cal-01",
    use: "calibration",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    topicId: "topic.matinee-sans-reunion",
    answerMode: "voice",
    durationMs: 52_000,
    targetMs: 60_000,
    answer:
      "Une matinée sans réunion changerait d'abord la qualité du travail de fond. La raison est simple : une tâche difficile demande un long moment d'affilée, et chaque réunion coupe ce moment en deux. Par exemple, le mois dernier, j'ai mis trois jours à corriger un bug que j'aurais réglé en une matinée calme, parce que j'étais interrompu toutes les heures. C'est pourquoi je propose de bloquer le jeudi matin pour toute l'équipe, et de faire le point dans un mois.",
    grades: { cadre: 3, clarte: 3, appuis: 3, concision: 3, enchainements: 3 },
  },
  {
    id: "prep-cal-02",
    use: "calibration",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    topicId: "topic.ecrans-a-table",
    answerMode: "voice",
    durationMs: 58_000,
    targetMs: 60_000,
    answer:
      "Alors le téléphone à table, c'est une grande question, hein. Moi j'ai des amis, ça dépend, il y en a qui regardent tout le temps. Après bon, des fois il faut bien, si on attend un message. Et du coup l'autre soir on a fait des crêpes, c'était sympa, enfin il y avait du monde. Et après il y a aussi les photos, on aime bien en prendre. Donc voilà, je sais pas trop, c'est comme on le sent, chacun fait un peu comme il veut, quoi.",
    grades: { cadre: 0, clarte: 0, appuis: 1, concision: 0, enchainements: 1 },
  },
  {
    id: "prep-cal-03",
    use: "calibration",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    topicId: "topic.documentation",
    answerMode: "text",
    durationMs: 95_000,
    targetMs: 180_000,
    answer:
      "Je pense qu'il faut écrire la documentation avant de développer. C'est mieux parce que ça aide à bien faire les choses et à être plus organisé.",
    grades: { cadre: 1, clarte: 2, appuis: 1, concision: 3, enchainements: 2 },
  },
  {
    id: "prep-cal-04",
    use: "calibration",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    topicId: "topic.messages-le-soir",
    answerMode: "voice",
    durationMs: 47_000,
    targetMs: 60_000,
    answer:
      "Non, je pense qu'il ne faut pas répondre le soir. Du coup, si on répond, les gens prennent l'habitude et ils attendent une réponse. Du coup, par exemple, des fois on reçoit un message tard et on y pense après. Du coup, non, je ne répondrais pas.",
    grades: { cadre: 2, clarte: 3, appuis: 1, concision: 3, enchainements: 1 },
  },
  {
    id: "prep-cal-05",
    use: "calibration",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    topicId: "topic.client-insatisfait",
    answerMode: "voice",
    durationMs: 59_000,
    targetMs: 60_000,
    answer:
      "Quand un client est déçu, il y a plusieurs choses, bien sûr, il faut rester calme, c'est important de rester calme. Ce que je veux dire, c'est que souvent on se justifie tout de suite, et ça, ce n'est pas terrible. Une fois, un client nous a écrit que la livraison avait deux semaines de retard, on a d'abord envoyé une longue explication, et il s'est énervé encore plus. Ensuite on l'a appelé, on l'a laissé parler dix minutes, et là ça s'est arrangé. Donc je dirais qu'il faut écouter, vraiment écouter, avant toute chose, l'écouter jusqu'au bout.",
    grades: { cadre: 1, clarte: 2, appuis: 2, concision: 1, enchainements: 2 },
  },
  {
    id: "prep-cal-06",
    use: "calibration",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    topicId: "topic.dette-technique",
    answerMode: "text",
    durationMs: 120_000,
    targetMs: 180_000,
    answer:
      "Il faut montrer à l'équipe ce que le désordre nous coûte. En effet, tant que personne ne voit ce coût, les nouveautés passent toujours en premier. Ainsi, la dernière fois, ajouter un simple champ dans un formulaire a pris quatre jours, dont trois à comprendre un module que personne n'ose toucher. Je proposerais donc de noter pendant deux semaines le temps perdu à cause de ce module, puis de décider avec ces chiffres. En résumé : rendre le coût visible convainc mieux qu'un discours.",
    grades: { cadre: 3, clarte: 3, appuis: 3, concision: 3, enchainements: 3 },
  },
  {
    id: "prep-test-01",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    topicId: "topic.cadeau-ou-experience",
    answerMode: "voice",
    durationMs: 44_000,
    targetMs: 60_000,
    answer:
      "Pour moi, mieux vaut offrir une sortie. Un objet finit souvent au fond d'un placard, alors qu'un moment partagé reste en mémoire. L'an dernier, j'ai emmené ma sœur faire un cours de poterie : elle en parle encore, et le bol tordu trône dans sa cuisine. Voilà pourquoi je choisis la sortie, surtout si on la vit ensemble.",
    grades: { cadre: 3, clarte: 3, appuis: 3, concision: 3, enchainements: 2 },
  },
  {
    id: "prep-test-02",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    topicId: "topic.leve-tot",
    answerMode: "voice",
    durationMs: 35_000,
    targetMs: 60_000,
    answer:
      "Se lever tôt, se lever tard, il y a les deux écoles. Le matin c'est calme. Le soir aussi c'est calme. Mon voisin se lève à cinq heures. Il y a des études, je crois. Bref.",
    grades: { cadre: 0, clarte: 0, appuis: 1, concision: 1, enchainements: 0 },
  },
  {
    id: "prep-test-03",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    topicId: "topic.teletravail-jours-fixes",
    answerMode: "text",
    durationMs: 100_000,
    targetMs: 180_000,
    answer:
      "Oui, les mêmes jours pour toute l'équipe. Sinon on vient au bureau et on se retrouve seul à faire des visios, ce qui n'a aucun intérêt.",
    grades: { cadre: 1, clarte: 2, appuis: 2, concision: 3, enchainements: 2 },
  },
  {
    id: "prep-test-04",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    topicId: "topic.estimation-large",
    answerMode: "voice",
    durationMs: 55_000,
    targetMs: 60_000,
    answer:
      "La semaine dernière, on a promis une version pour vendredi et elle est sortie le mercredi suivant. Et après, le commercial a dû rappeler le client. Et après, on a travaillé tard. Parce qu'un délai trop serré, on ne le tient pas, et les gens ne nous croient plus. Et après voilà, je préfère annoncer un délai prudent.",
    grades: { cadre: 1, clarte: 2, appuis: 2, concision: 2, enchainements: 1 },
  },
  {
    id: "prep-test-05",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    topicId: "topic.relecture-en-binome",
    answerMode: "text",
    durationMs: 150_000,
    targetMs: 180_000,
    answer:
      "Je recommande la relecture à deux, côte à côte, pour les changements délicats. D'une part, l'auteur explique ses choix de vive voix, ce qui fait apparaître les hypothèses fragiles avant même que le collègue ne lise le code. D'autre part, les désaccords se règlent en quelques minutes au lieu de traîner sur deux jours de commentaires. Récemment, sur une migration de base de données, mon binôme m'a arrêté à la troisième ligne : mon script aurait effacé l'historique des commandes. En revanche, pour une petite correction, chacun de son côté suffit. Je réserverais donc le côte à côte à tout ce qui touche aux données.",
    grades: { cadre: 3, clarte: 3, appuis: 3, concision: 3, enchainements: 3 },
  },
  {
    id: "prep-test-06",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    topicId: "topic.livre-ou-film",
    answerMode: "voice",
    durationMs: 57_000,
    targetMs: 60_000,
    answer:
      "Moi le livre ou le film, c'est vrai que c'est une bonne question, parce que les deux sont intéressants, chacun à sa façon, on va dire. Si je devais choisir, et bon, je vais choisir, je commencerais plutôt par le livre, enfin en général. Parce que dans le livre il y a plus de choses, plus de détails, c'est plus détaillé, quoi, on a les pensées des personnages, ce qu'ils pensent. Par exemple il y a des films où il manque des choses par rapport au livre, des passages entiers qui manquent. Voilà, donc le livre d'abord, je pense, mais après chacun voit.",
    grades: { cadre: 2, clarte: 2, appuis: 1, concision: 1, enchainements: 2 },
  },
  {
    id: "prep-test-07",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    topicId: "topic.feedback-regulier",
    answerMode: "voice",
    durationMs: 49_000,
    targetMs: 60_000,
    answer:
      "Je préfère un retour chaque semaine. Parce qu'on peut corriger tout de suite, au lieu de traîner la même erreur pendant des mois. Par exemple, on m'a dit un vendredi que mes comptes rendus étaient trop longs, et dès le lundi je les ai raccourcis de moitié. Et le bilan tous les six mois, lui, arrive trop tard pour ça. Donc chaque semaine, même dix minutes.",
    grades: { cadre: 3, clarte: 3, appuis: 3, concision: 2, enchainements: 2 },
  },
  {
    id: "prep-test-08",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    topicId: "topic.dire-non-au-manager",
    answerMode: "voice",
    durationMs: 38_000,
    targetMs: 60_000,
    answer:
      "Il faut lui montrer la liste de ce qu'on a en cours et lui demander ce qui passe en premier. Comme ça, le choix devient le sien aussi. Moi, quand j'ai fait ça avec quatre dossiers ouverts, mon responsable en a repoussé deux sans discuter.",
    grades: { cadre: 2, clarte: 2, appuis: 3, concision: 3, enchainements: 2 },
  },
  {
    id: "prep-test-09",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    topicId: "topic.vacances-organisees",
    answerMode: "text",
    durationMs: 80_000,
    targetMs: 180_000,
    answer:
      "Il y a du pour et du contre. Prévoir, c'est rassurant. Improviser, c'est agréable aussi. Tout dépend des gens et des situations, par exemple certaines personnes aiment prévoir et d'autres non.",
    grades: { cadre: 0, clarte: 0, appuis: 1, concision: 1, enchainements: 1 },
  },
  {
    id: "prep-test-10",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    topicId: "topic.ville-ou-campagne",
    answerMode: "voice",
    durationMs: 53_000,
    targetMs: 60_000,
    answer:
      "La ville, sans hésiter. D'abord parce que tout est proche, et quand tout est proche on gagne du temps chaque jour. Par exemple, je vais au travail à pied en douze minutes, alors qu'un ancien collègue fait une heure et demie de voiture par jour depuis qu'il a déménagé. Du coup, la ville l'emporte pour moi.",
    grades: { cadre: 3, clarte: 3, appuis: 3, concision: 2, enchainements: 2 },
  },
];
