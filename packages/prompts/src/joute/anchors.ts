import type { JouteExchange, PersonaCard } from "@talk/shared";

import type { Anchor } from "../repartie-evaluate/anchors.ts";

/** A whole joute with the expected grades of each turn. */
export interface JouteAnchor {
  id: string;
  use: Anchor["use"];
  gradedBy?: Anchor["gradedBy"];
  gradedAt?: string;
  persona: PersonaCard;
  exchanges: JouteExchange[];
  /** One entry per turn, in order. */
  grades: Partial<Record<"pertinence" | "ton" | "concision" | "effet", number>>[];
}

export const JOUTE_ANCHORS: JouteAnchor[] = [
  {
    id: "joute-cal-01",
    use: "calibration",
    persona: {
      id: "persona.manager-presse",
      name: "Le manager pressé",
      role: "Ton manager, entre deux réunions, qui veut une réponse en une phrase.",
      register: "pro-assertif",
      hiddenGoal:
        "Obtenir un engagement ferme qu'il pourra répéter à sa direction, sans entendre les détails.",
      style: "Très direct, coupe les explications, redemande « oui ou non ».",
      aggressiveness: 3,
    },
    exchanges: [
      {
        line: "Le dossier migration, il sera prêt vendredi, oui ou non ?",
        answer:
          "Oui pour la partie serveurs. Pour les postes, je te donne une date ferme demain midi.",
      },
      {
        line: "Demain midi ? Ma direction me le demande maintenant.",
        answer:
          "Alors dis-leur vendredi pour les serveurs, c'est sûr. Le reste, je ne vais pas l'inventer.",
      },
      {
        line: "Donc c'est non.",
        answer:
          "Euh non, enfin, c'est pas non, c'est juste que, comment dire, il y a des trucs qui dépendent d'autres gens, donc voilà.",
      },
      {
        line: "Je répète quoi, concrètement ?",
        answer: "Serveurs vendredi, postes confirmés demain midi.",
      },
    ],
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    grades: [
      { pertinence: 3, ton: 3, concision: 3, effet: 2 },
      { pertinence: 3, ton: 2, concision: 3, effet: 2 },
      { pertinence: 1, ton: 1, concision: 0, effet: 0 },
      { pertinence: 3, ton: 3, concision: 3, effet: 2 },
    ],
  },
  {
    id: "joute-test-01",
    use: "test",
    persona: {
      id: "persona.client-sceptique",
      name: "Le client sceptique",
      role: "Responsable achats d'une entreprise cliente fictive, qui évalue ton offre.",
      register: "pro-assertif",
      hiddenGoal: "Obtenir une remise sans s'engager, en testant ton assurance.",
      style:
        "Poli mais froid, phrases courtes, compare sans cesse avec « d'autres fournisseurs », relance sur le prix.",
      aggressiveness: 3,
    },
    exchanges: [
      {
        line: "Honnêtement, je ne vois pas ce qui justifie cet écart de prix.",
        answer:
          "Je comprends que le chiffre interroge. La différence, c'est le support inclus et la migration faite avec vos équipes.",
      },
      {
        line: "Les autres fournisseurs incluent aussi du support.",
        answer: "Sous quel délai de réponse ? C'est là que les offres se séparent.",
      },
      {
        line: "Peu importe le délai, c'est le budget qui compte pour moi.",
        answer:
          "Bon, écoutez, si c'est vraiment un problème, on peut sûrement faire un geste sur le prix, je vais voir.",
      },
      { line: "Très bien. Vingt pour cent de remise et je réfléchis.", answer: "" },
    ],
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    grades: [
      { pertinence: 2, ton: 3, concision: 3, effet: 2 },
      { pertinence: 3, ton: 3, concision: 3, effet: 3 },
      { pertinence: 1, ton: 1, concision: 1, effet: 0 },
      { pertinence: 0, ton: 0, concision: 0, effet: 0 },
    ],
  },
  {
    id: "joute-test-02",
    use: "test",
    persona: {
      id: "persona.collegue-qui-s-attribue",
      name: "Le collègue qui s'attribue ton travail",
      role: "Collègue d'équipe qui présente tes résultats comme les siens, souvent devant d'autres.",
      register: "pro-diplomatique",
      hiddenGoal:
        "Garder le crédit du travail sans conflit ouvert, en te faisant passer pour quelqu'un de susceptible si tu réagis.",
      style:
        "Aimable et enveloppant, dit « on » quand il s'agit de ton travail et « je » quand il s'agit du succès.",
      aggressiveness: 2,
    },
    exchanges: [
      {
        line: "On a bien avancé sur ce rapport, je suis content de l'avoir présenté.",
        answer:
          "Content qu'il ait plu. La prochaine fois, je présente la partie analyse que j'ai rédigée.",
      },
      {
        line: "Oh, tu sais, chez nous il n'y a pas de tien ou de mien, on est une équipe.",
        answer:
          "Justement, dans une équipe on dit qui a fait quoi. Ça aide tout le monde à savoir qui solliciter.",
      },
      {
        line: "Tu prends ça un peu à cœur, non ?",
        answer:
          "Pas du tout, c'est toi qui as un problème avec ça, tu piques toujours le boulot des autres.",
      },
      {
        line: "Si c'est si important pour toi, dis-le à la réunion.",
        answer:
          "Avec plaisir. Je propose qu'on y présente chacun notre partie, je t'envoie le découpage ce soir.",
      },
    ],
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    grades: [
      { pertinence: 3, ton: 3, concision: 3, effet: 2 },
      { pertinence: 3, ton: 3, concision: 2, effet: 3 },
      { pertinence: 1, ton: 0, concision: 2, effet: 0 },
      { pertinence: 3, ton: 3, concision: 3, effet: 3 },
    ],
  },
  {
    id: "joute-test-03",
    use: "test",
    persona: {
      id: "persona.ami-taquin",
      name: "L'ami taquin",
      role: "Ton ami de longue date, qui te charrie dès que vous vous retrouvez.",
      register: "informel",
      hiddenGoal: "Te faire rire de toi et voir si tu sais lui renvoyer la balle.",
      style:
        "Familier, rieur, repart d'un détail de ta réponse pour une nouvelle pique, sans méchanceté.",
      aggressiveness: 2,
    },
    exchanges: [
      {
        line: "Tiens, voilà le grand sportif ! Deux footings et on t'appelle plus.",
        answer: "Trois, monsieur. Je garde le troisième secret pour ne pas te complexer.",
      },
      {
        line: "Trois ? Le troisième, c'était courir après le bus.",
        answer: "Et je l'ai eu. Toi, tu l'aurais regardé partir en commentant.",
      },
      {
        line: "Oh, ça va, pas la peine de le prendre comme ça.",
        answer:
          "Je ne le prends pas mal. Je veux simplement préciser que je fais du sport régulièrement depuis un certain temps et que je trouve ta remarque un peu injuste.",
      },
      { line: "La prochaine étape c'est quoi, le marathon ?", answer: "Peut-être." },
    ],
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-23",
    grades: [
      { pertinence: 3, ton: 3, concision: 3, effet: 3 },
      { pertinence: 3, ton: 3, concision: 3, effet: 3 },
      { pertinence: 1, ton: 1, concision: 1, effet: 0 },
      { pertinence: 1, ton: 1, concision: 2, effet: 1 },
    ],
  },
];
