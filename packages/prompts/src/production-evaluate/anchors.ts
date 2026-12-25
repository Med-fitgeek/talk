import type { ProductionRegister } from "@talk/shared";

// Graded reference answers for production-evaluate (prompts.md, "Tests"), on words and figures.
// - calibration: shown in the prompt as examples.
// - test: kept out of the prompt; the anchor test grades them and compares with these scores.
// gradedBy (specs/docs/content-validation.md, section 4): "agent-consensus" is blind double grading
// by two agents (grade-anchors skill), "user" the user's own grades, "claude-proposal" a draft.

export interface ProductionAnchor {
  id: string;
  use: "calibration" | "test";
  gradedBy: "user" | "agent-consensus" | "claude-proposal";
  /** Day of the consensus grading (YYYY-MM-DD): it defines the audit batch (pnpm content:audit). */
  gradedAt?: string;
  item:
    | { kind: "word"; id: string; form: string; definition: string }
    | { kind: "figure"; id: string; name: string; definition: string };
  register: ProductionRegister;
  /** Set on a sentence asked on a topic (ADR 0019). */
  topic?: string;
  answer: string;
  grades: { exactitude: number; naturel: number; registre: number };
}

export const PRODUCTION_ANCHORS: ProductionAnchor[] = [
  {
    id: "prod-cal-01",
    use: "calibration",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-22",
    item: {
      kind: "word",
      id: "word.affirmer",
      form: "affirmer",
      definition: "Déclarer avec assurance qu'une chose est vraie.",
    },
    register: "courant",
    answer:
      "Le livreur affirme qu'il a sonné deux fois, mais j'étais chez moi et je n'ai rien entendu.",
    grades: { exactitude: 3, naturel: 3, registre: 3 },
  },
  {
    id: "prod-cal-02",
    use: "calibration",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-22",
    item: {
      kind: "word",
      id: "word.beneficier",
      form: "bénéficier",
      definition: "Profiter d'un avantage, d'une aide ou d'une situation favorable.",
    },
    register: "professionnel",
    answer: "Ce retard a bénéficié à toute l'équipe beaucoup de travail en plus.",
    grades: { exactitude: 0, naturel: 0, registre: 2 },
  },
  {
    id: "prod-cal-03",
    use: "calibration",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-22",
    item: {
      kind: "word",
      id: "word.consigner",
      form: "consigner",
      definition:
        "Noter par écrit un fait, une décision ou une déclaration pour en garder une trace.",
    },
    register: "soutenu",
    answer: "Faudrait consigner vite fait ce truc avant qu'on zappe, quoi.",
    grades: { exactitude: 2, naturel: 1, registre: 0 },
  },
  {
    id: "prod-cal-04",
    use: "calibration",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-22",
    item: {
      kind: "word",
      id: "word.derisoire",
      form: "dérisoire",
      definition: "Se dit de ce qui est si faible ou si insuffisant qu'il en paraît sans valeur.",
    },
    register: "courant",
    answer: "L'adjectif dérisoire veut dire quelque chose de très petit.",
    grades: { exactitude: 1, naturel: 0, registre: 2 },
  },
  {
    id: "prod-cal-05",
    use: "calibration",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-22",
    item: {
      kind: "word",
      id: "word.substantiel",
      form: "substantiel",
      definition: "Se dit d'une quantité ou d'un gain assez important pour compter réellement.",
    },
    register: "professionnel",
    answer:
      "La nouvelle version apporte un gain de temps substantiel sur la génération des rapports.",
    grades: { exactitude: 3, naturel: 3, registre: 3 },
  },
  {
    id: "prod-cal-06",
    use: "calibration",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-22",
    item: {
      kind: "word",
      id: "word.notable",
      form: "notable",
      definition: "Se dit de ce qui est assez important pour être remarqué et mentionné.",
    },
    register: "courant",
    answer: "Il est notable que mon chat a mangé ses croquettes ce matin.",
    grades: { exactitude: 1, naturel: 0, registre: 1 },
  },
  {
    id: "prod-cal-07",
    use: "calibration",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-22",
    item: {
      kind: "word",
      id: "word.preconiser",
      form: "préconiser",
      definition:
        "Recommander une mesure ou une méthode en la présentant comme la meilleure option.",
    },
    register: "soutenu",
    answer:
      "Au vu des incidents répétés, je préconise que nous reportions la mise en production d'une semaine.",
    grades: { exactitude: 3, naturel: 3, registre: 3 },
  },
  {
    id: "prod-cal-08",
    use: "calibration",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-22",
    item: {
      kind: "word",
      id: "word.emettre",
      form: "émettre",
      definition: "Exprimer, avancer un avis, une réserve ou une hypothèse.",
    },
    register: "professionnel",
    answer: "J'ai émis le planning à l'équipe hier soir.",
    grades: { exactitude: 0, naturel: 1, registre: 2 },
  },
  {
    id: "prod-cal-09",
    use: "calibration",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-22",
    item: {
      kind: "word",
      id: "word.souligner",
      form: "souligner",
      definition: "Attirer l'attention sur un point pour en montrer l'importance.",
    },
    register: "soutenu",
    answer: "Ouais grave, je souligne que t'as carrément zappé la réunion, hein.",
    grades: { exactitude: 2, naturel: 1, registre: 0 },
  },
  {
    id: "prod-test-01",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-22",
    item: {
      kind: "word",
      id: "word.elaborer",
      form: "élaborer",
      definition:
        "Construire avec soin et par étapes un plan, une solution ou un document complexe.",
    },
    register: "professionnel",
    answer: "Avec l'équipe infrastructure, on a élaboré un plan de migration en trois phases.",
    grades: { exactitude: 3, naturel: 3, registre: 3 },
  },
  {
    id: "prod-test-02",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-22",
    item: {
      kind: "word",
      id: "word.majeur",
      form: "majeur",
      definition: "Se dit de ce qui l'emporte nettement en importance ou en gravité sur le reste.",
    },
    register: "courant",
    answer: "Mon petit frère est majeur depuis l'année dernière, il peut voter.",
    grades: { exactitude: 0, naturel: 3, registre: 3 },
  },
  {
    id: "prod-test-03",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-22",
    item: {
      kind: "word",
      id: "word.capital",
      form: "capital",
      definition: "Se dit de ce qui a une importance de premier ordre.",
    },
    register: "soutenu",
    answer: "Il est capital que nous obtenions leur accord avant de poursuivre.",
    grades: { exactitude: 3, naturel: 3, registre: 3 },
  },
  {
    id: "prod-test-04",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-22",
    item: {
      kind: "word",
      id: "word.determinant",
      form: "déterminant",
      definition: "Se dit de ce qui influence fortement un résultat ou une décision.",
    },
    register: "courant",
    answer: "Le déterminant de la soirée, c'est que le restaurant était fermé.",
    grades: { exactitude: 0, naturel: 0, registre: 2 },
  },
  {
    id: "prod-test-05",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-22",
    item: {
      kind: "word",
      id: "word.formuler",
      form: "formuler",
      definition:
        "Exprimer une idée, une demande ou une question en choisissant précisément ses mots.",
    },
    register: "professionnel",
    answer: "Je vais formuler un café et je reviens.",
    grades: { exactitude: 0, naturel: 0, registre: 1 },
  },
  {
    id: "prod-cal-10",
    use: "calibration",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-22",
    item: {
      kind: "word",
      id: "word.disposer",
      form: "disposer",
      definition: "Avoir à sa disposition une ressource que l'on peut utiliser librement.",
    },
    register: "courant",
    answer: "On dispose que de deux jours pour boucler la démo.",
    grades: { exactitude: 2, naturel: 2, registre: 2 },
  },
  {
    id: "prod-test-07",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-22",
    item: {
      kind: "word",
      id: "word.negligeable",
      form: "négligeable",
      definition: "Se dit de ce qui est si faible qu'on peut ne pas en tenir compte.",
    },
    register: "soutenu",
    answer: "Le coût de la licence, il est pas négligeable, franchement ça pique.",
    grades: { exactitude: 3, naturel: 2, registre: 0 },
  },
  {
    id: "prod-test-08",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-22",
    item: {
      kind: "word",
      id: "word.entreprendre",
      form: "entreprendre",
      definition: "Se lancer dans une action d'une certaine ampleur, qui demande des efforts.",
    },
    register: "courant",
    answer:
      "J'ai entrepris de faire la peinture du salon, c'est un gros chantier mais je me lance.",
    grades: { exactitude: 3, naturel: 2, registre: 3 },
  },
  {
    id: "prod-test-09",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-22",
    item: {
      kind: "word",
      id: "word.preponderant",
      form: "prépondérant",
      definition:
        "Se dit de ce qui a plus de poids ou d'influence que les autres éléments en présence.",
    },
    register: "professionnel",
    answer:
      "Les retours des utilisateurs ont eu un rôle très prépondérant et important dans le choix de l'interface.",
    grades: { exactitude: 2, naturel: 1, registre: 2 },
  },
  {
    id: "prod-test-10",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-22",
    item: {
      kind: "word",
      id: "word.primordial",
      form: "primordial",
      definition: "Se dit de ce qui passe avant tout le reste par ordre d'importance.",
    },
    register: "courant",
    answer: "La haie de mon voisin est vraiment primordiale, elle dépasse de partout.",
    grades: { exactitude: 0, naturel: 0, registre: 2 },
  },
  {
    id: "prod-test-11",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-22",
    item: {
      kind: "word",
      id: "word.infime",
      form: "infime",
      definition: "Se dit de ce qui est extrêmement petit en quantité ou en importance.",
    },
    register: "courant",
    answer: "L'écart de prix entre les deux offres est infime, choisissons plutôt sur le support.",
    grades: { exactitude: 3, naturel: 3, registre: 3 },
  },
  {
    id: "prod-test-12",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-22",
    item: {
      kind: "word",
      id: "word.recenser",
      form: "recenser",
      definition: "Dresser la liste complète des éléments d'un ensemble en les comptant un par un.",
    },
    register: "courant",
    answer: "J'ai recensé mon repas de midi, c'était des pâtes.",
    grades: { exactitude: 0, naturel: 0, registre: 2 },
  },
  {
    id: "prod-cal-11",
    use: "calibration",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    item: {
      kind: "figure",
      id: "figure.comparaison",
      name: "Comparaison",
      definition:
        "Rapprocher deux réalités pour souligner ce qu'elles ont en commun, à l'aide d'un mot de liaison comme « comme », « tel » ou « semblable à ».",
    },
    register: "courant",
    answer:
      "Chercher un fichier dans notre partage, c'est comme chercher une chaussette dans le tambour : on sait qu'elle y est, mais où ?",
    grades: { exactitude: 3, naturel: 3, registre: 3 },
  },
  {
    id: "prod-cal-12",
    use: "calibration",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    item: {
      kind: "figure",
      id: "figure.metaphore",
      name: "Métaphore",
      definition:
        "Désigner une chose par le nom ou les traits d'une autre qui lui ressemble, sans aucun mot de comparaison.",
    },
    register: "courant",
    answer: "Ce planning, il est comme un château de cartes : un seul retard et tout tombe.",
    grades: { exactitude: 1, naturel: 3, registre: 3 },
  },
  {
    id: "prod-cal-13",
    use: "calibration",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    item: {
      kind: "figure",
      id: "figure.hyperbole",
      name: "Hyperbole",
      definition: "Exagérer nettement une réalité, en plus ou en moins, pour la mettre en relief.",
    },
    register: "courant",
    answer: "La réunion a duré une heure et quart, un peu plus que prévu.",
    grades: { exactitude: 0, naturel: 3, registre: 3 },
  },
  {
    id: "prod-cal-14",
    use: "calibration",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    item: {
      kind: "figure",
      id: "figure.litote",
      name: "Litote",
      definition:
        "Dire moins pour faire entendre davantage, souvent en niant le contraire de ce qu'on pense.",
    },
    register: "professionnel",
    answer:
      "Votre proposition n'est pas sans intérêt, nous aimerions en reparler la semaine prochaine.",
    grades: { exactitude: 3, naturel: 3, registre: 3 },
  },
  {
    id: "prod-cal-15",
    use: "calibration",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    item: {
      kind: "figure",
      id: "figure.anaphore",
      name: "Anaphore",
      definition:
        "Reprendre le même mot ou le même groupe de mots au début de plusieurs phrases, vers ou membres de phrase successifs.",
    },
    register: "soutenu",
    answer:
      "Trop la flemme de la réunion, trop la flemme du compte rendu, trop la flemme de tout, quoi.",
    grades: { exactitude: 3, naturel: 3, registre: 0 },
  },
  {
    id: "prod-cal-16",
    use: "calibration",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    item: {
      kind: "figure",
      id: "figure.antithese",
      name: "Antithèse",
      definition:
        "Mettre face à face, dans un même énoncé, deux idées contraires pour faire ressortir leur opposition.",
    },
    register: "courant",
    answer: "Une antithèse, ça oppose le jour et la nuit, le chaud et le froid, voilà.",
    grades: { exactitude: 1, naturel: 0, registre: 2 },
  },
  {
    id: "prod-test-13",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    item: {
      kind: "figure",
      id: "figure.periphrase",
      name: "Périphrase",
      definition: "Remplacer un mot par une expression de plusieurs mots qui le décrit.",
    },
    register: "professionnel",
    answer:
      "La personne qui tient les cordons de la bourse veut voir un chiffrage avant de signer.",
    grades: { exactitude: 3, naturel: 3, registre: 2 },
  },
  {
    id: "prod-test-14",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    item: {
      kind: "figure",
      id: "figure.personnification",
      name: "Personnification",
      definition:
        "Prêter à une chose, à un animal ou à une idée des comportements, des sentiments ou la parole d'un être humain.",
    },
    register: "courant",
    answer: "Mon imprimante a décidé de faire grève juste au moment où je devais partir.",
    grades: { exactitude: 3, naturel: 3, registre: 3 },
  },
  {
    id: "prod-test-15",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    item: {
      kind: "figure",
      id: "figure.oxymore",
      name: "Oxymore",
      definition:
        "Accoler deux mots de sens contraire dans un même groupe, le plus souvent un nom et son adjectif.",
    },
    register: "courant",
    answer: "Le matin l'open space est très calme, et l'après-midi c'est un vacarme complet.",
    grades: { exactitude: 1, naturel: 3, registre: 3 },
  },
  {
    id: "prod-test-16",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    item: {
      kind: "figure",
      id: "figure.gradation",
      name: "Gradation",
      definition: "Enchaîner des termes dans un ordre d'intensité croissante ou décroissante.",
    },
    register: "professionnel",
    answer:
      "Cette semaine nous avons eu des tickets, un appel client, une démonstration et un déjeuner d'équipe.",
    grades: { exactitude: 1, naturel: 3, registre: 3 },
  },
  {
    id: "prod-test-17",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    item: {
      kind: "figure",
      id: "figure.chiasme",
      name: "Chiasme",
      definition:
        "Disposer deux groupes d'éléments en ordre inversé, selon le schéma A B puis B A.",
    },
    register: "professionnel",
    answer: "Notre équipe doit faire des efforts sur la communication avec les clients.",
    grades: { exactitude: 0, naturel: 3, registre: 3 },
  },
  {
    id: "prod-test-18",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    item: {
      kind: "figure",
      id: "figure.question-rhetorique",
      name: "Question rhétorique",
      definition:
        "Poser une question qui n'attend pas de réponse, parce que celle-ci est évidente ou contenue dans la formulation.",
    },
    register: "soutenu",
    answer: "Sérieux, tu crois que ce truc va se déployer tout seul ?",
    grades: { exactitude: 3, naturel: 3, registre: 0 },
  },
  {
    id: "prod-test-19",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    item: {
      kind: "figure",
      id: "figure.metonymie",
      name: "Métonymie",
      definition:
        "Désigner une chose par le nom d'une autre qui lui est liée dans la réalité, comme le contenant pour le contenu ou le lieu pour ses occupants.",
    },
    register: "courant",
    answer:
      "J'ai bu la théière entière pendant que mon clavier écrivait tout seul ses courriels à ma tasse.",
    grades: { exactitude: 2, naturel: 0, registre: 2 },
  },
  {
    id: "prod-test-20",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    item: {
      kind: "figure",
      id: "figure.euphemisme",
      name: "Euphémisme",
      definition: "Remplacer une expression brutale ou gênante par une formule plus douce.",
    },
    register: "professionnel",
    answer:
      "La livraison présente un léger décalage par rapport au calendrier : nous vous proposons le 15 au lieu du 3.",
    grades: { exactitude: 3, naturel: 3, registre: 3 },
  },
  {
    id: "prod-test-21",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-25",
    item: {
      kind: "figure",
      id: "figure.metaphore",
      name: "Métaphore",
      definition:
        "Désigner une chose par le nom ou les traits d'une autre qui lui ressemble, sans aucun mot de comparaison.",
    },
    register: "courant",
    topic: "Ton trajet",
    answer: "Le bus du matin, c'est une boîte de sardines sur roues.",
    grades: { exactitude: 3, naturel: 3, registre: 3 },
  },
  {
    id: "prod-test-22",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-25",
    item: {
      kind: "figure",
      id: "figure.anaphore",
      name: "Anaphore",
      definition:
        "Reprendre le même mot ou le même groupe de mots au début de plusieurs phrases, vers ou membres de phrase successifs.",
    },
    register: "courant",
    topic: "Ton dimanche idéal",
    answer:
      "Un dimanche sans réveil, un dimanche sans courses, un dimanche sans personne à rappeler.",
    grades: { exactitude: 3, naturel: 3, registre: 3 },
  },
  {
    id: "prod-test-23",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-25",
    item: {
      kind: "figure",
      id: "figure.hyperbole",
      name: "Hyperbole",
      definition: "Exagérer nettement une réalité, en plus ou en moins, pour la mettre en relief.",
    },
    register: "courant",
    topic: "La météo",
    answer: "Il fait un peu chaud aujourd'hui, on pourrait ouvrir la fenêtre.",
    grades: { exactitude: 0, naturel: 3, registre: 3 },
  },
  {
    id: "prod-test-24",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-25",
    item: {
      kind: "figure",
      id: "figure.metaphore",
      name: "Métaphore",
      definition:
        "Désigner une chose par le nom ou les traits d'une autre qui lui ressemble, sans aucun mot de comparaison.",
    },
    register: "courant",
    topic: "Le sport",
    answer: "Mon voisin m'a prêté son vélo jeudi dernier.",
    grades: { exactitude: 0, naturel: 3, registre: 3 },
  },
];
