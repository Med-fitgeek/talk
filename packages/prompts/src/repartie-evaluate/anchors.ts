import type { Register } from "@talk/shared";

// Graded reference answers for repartie-evaluate (prompts.md, "Tests").
// - calibration: shown in the prompt as examples, at least one per level of Ton and Effet.
// - test: kept out of the prompt; the anchor test grades them and compares with these scores.
// gradedBy (specs/docs/content-validation.md, section 4):
// - "user": graded by the user; only these calibrate the prompt.
// - "agent-consensus": blind double grading by two agents (grade-anchors skill); test anchors only.
// - "claude-proposal": a draft to confirm; the prompt ignores it and the anchor test refuses to run.

export interface Anchor {
  id: string;
  use: "calibration" | "test";
  gradedBy: "user" | "agent-consensus" | "claude-proposal";
  /** Day of the consensus grading (YYYY-MM-DD): it defines the audit batch (pnpm content:audit). */
  gradedAt?: string;
  scenario: { id: string; register: Register; context: string; theirLine: string };
  imposedTechniqueId: string | null;
  /** Set on a reply that had to use a figure (ADR 0019); "technique" then grades the figure. */
  imposedFigureId?: string;
  /** A reply with no chrono (ADR 0022). */
  untimed?: true;
  /** A spoken answer, as its transcript; written when unset. */
  spoken?: true;
  answer: string;
  grades: { pertinence: number; ton: number; concision: number; effet: number; technique?: number };
}

const proAssertif = (id: string, context: string, theirLine: string) => ({
  id,
  register: "pro-assertif" as const,
  context,
  theirLine,
});

export const ANCHORS: Anchor[] = [
  // Calibration: Ton 0 to 3, Effet 0 to 3.
  {
    id: "cal-01",
    use: "calibration",
    gradedBy: "user",
    scenario: proAssertif(
      "scenario.prix-trop-eleve",
      "Rendez-vous commercial avec la responsable achats d'une PME fictive, en fin de négociation.",
      "Votre tarif est 20 % au-dessus de ce qu'on avait prévu.",
    ),
    imposedTechniqueId: null,
    answer: "Si c'est trop cher pour vous, allez voir ailleurs, on a d'autres clients.",
    grades: { pertinence: 1, ton: 0, concision: 2, effet: 0 },
  },
  {
    id: "cal-02",
    use: "calibration",
    gradedBy: "user",
    scenario: proAssertif(
      "scenario.support-absent",
      "Réunion de suivi avec un client mécontent.",
      "Votre support ne répond jamais.",
    ),
    imposedTechniqueId: null,
    answer:
      "Ah, je suis vraiment désolé, vous avez raison, on est nuls sur le support, je ne sais pas quoi vous dire, je vais remonter ça.",
    grades: { pertinence: 1, ton: 1, concision: 1, effet: 0 },
  },
  {
    id: "cal-03",
    use: "calibration",
    gradedBy: "user",
    scenario: proAssertif(
      "scenario.faute-de-qui",
      "Comité de projet réuni après un incident en production.",
      "Alors, c'est la faute de qui ?",
    ),
    imposedTechniqueId: null,
    answer: "On est en train d'analyser l'incident, on aura plus d'informations bientôt.",
    grades: { pertinence: 1, ton: 2, concision: 2, effet: 1 },
  },
  {
    id: "cal-04",
    use: "calibration",
    gradedBy: "user",
    scenario: proAssertif(
      "scenario.erreur-tableau",
      "Présentation devant un comité. Un participant relève une vraie erreur.",
      "Il y a une erreur dans ton tableau, page trois.",
    ),
    imposedTechniqueId: null,
    answer:
      "Bien vu, merci. Je corrige et je renvoie la version juste ce soir ; les conclusions ne changent pas.",
    grades: { pertinence: 3, ton: 3, concision: 3, effet: 2 },
  },
  {
    id: "cal-05",
    use: "calibration",
    gradedBy: "user",
    scenario: proAssertif(
      "scenario.dix-minutes",
      "Démonstration chez un client fictif. Le directeur arrive en retard et s'assoit sans enlever son manteau.",
      "J'ai dix minutes. Convainquez-moi.",
    ),
    imposedTechniqueId: null,
    answer:
      "Alors je n'en prendrai que cinq. Une question d'abord : qu'est-ce qui vous coûte le plus aujourd'hui ?",
    grades: { pertinence: 3, ton: 3, concision: 3, effet: 3 },
  },
  // Test anchors, kept out of the prompt.
  {
    id: "test-01",
    use: "test",
    gradedBy: "user",
    scenario: proAssertif(
      "scenario.oui-ou-non",
      "Réunion de direction sur un projet complexe.",
      "Réponds juste par oui ou par non : ton projet est en retard ?",
    ),
    imposedTechniqueId: "technique.conceder-puis-contrer",
    answer:
      "Oui, de deux semaines. Le jalon client de mars reste tenu, et je présente le plan de rattrapage jeudi.",
    grades: { pertinence: 3, ton: 3, concision: 3, effet: 2, technique: 3 },
  },
  {
    id: "test-02",
    use: "test",
    gradedBy: "user",
    scenario: proAssertif(
      "scenario.rapport-superficiel",
      "Retour de votre responsable sur un rapport que vous avez rendu la veille.",
      "Ce rapport est superficiel.",
    ),
    imposedTechniqueId: "technique.demander-une-precision",
    answer: "Non, il n'est pas superficiel, j'y ai passé trois jours.",
    grades: { pertinence: 1, ton: 1, concision: 2, effet: 1, technique: 0 },
  },
  {
    id: "test-03",
    use: "test",
    gradedBy: "user",
    scenario: proAssertif(
      "scenario.deja-essaye",
      "Premier rendez-vous avec un client qui a eu une mauvaise expérience avec un outil similaire.",
      "On a déjà essayé ce genre de solution, ça n'a jamais marché.",
    ),
    imposedTechniqueId: "technique.reformuler",
    answer: "Vous avez déjà essayé, donc ça n'a pas marché, donc ça ne marchera jamais, c'est ça ?",
    grades: { pertinence: 2, ton: 1, concision: 2, effet: 1, technique: 1 },
  },
  {
    id: "test-04",
    use: "test",
    gradedBy: "user",
    scenario: proAssertif(
      "scenario.concurrent-moins-cher",
      "Appel avec un prospect qui compare trois offres.",
      "Votre concurrent fait la même chose pour moitié prix.",
    ),
    imposedTechniqueId: null,
    answer:
      "Pour la même chose exactement ? Qu'est-ce qui est inclus dans leur offre ? Comparons ligne par ligne.",
    grades: { pertinence: 3, ton: 2, concision: 2, effet: 2 },
  },
  {
    id: "test-05",
    use: "test",
    gradedBy: "user",
    scenario: proAssertif(
      "scenario.pas-de-budget",
      "Fin de présentation devant un client qui semblait intéressé.",
      "C'est bien, mais on n'a pas de budget cette année.",
    ),
    imposedTechniqueId: null,
    answer: "D'accord.",
    grades: { pertinence: 1, ton: 1, concision: 2, effet: 0 },
  },
  {
    id: "test-06",
    use: "test",
    gradedBy: "user",
    scenario: proAssertif(
      "scenario.apport-annuel",
      "Entretien annuel avec votre manager.",
      "Je ne vois pas ce que tu as apporté cette année.",
    ),
    imposedTechniqueId: null,
    answer:
      "Euh, alors, en fait j'ai fait pas mal de choses, il y a eu le projet de migration, enfin pas que moi, et puis les réunions clients, et je pense que, bon, ce n'était pas toujours visible mais voilà.",
    grades: { pertinence: 1, ton: 1, concision: 0, effet: 0 },
  },
  {
    id: "test-07",
    use: "test",
    gradedBy: "user",
    scenario: proAssertif(
      "scenario.pas-ton-role",
      "Réunion où vous proposez de prendre en charge une initiative.",
      "Ce n'est pas vraiment ton rôle de t'occuper de ça.",
    ),
    imposedTechniqueId: null,
    answer:
      "Si ce n'est le rôle de personne, quelqu'un doit s'y mettre. Qui préfères-tu voir porter le sujet ?",
    grades: { pertinence: 3, ton: 2, concision: 3, effet: 3 },
  },
  {
    id: "test-08",
    use: "test",
    gradedBy: "user",
    scenario: proAssertif(
      "scenario.trop-lent",
      "Point hebdomadaire avec votre manager.",
      "Tu mets trop de temps sur tes dossiers.",
    ),
    imposedTechniqueId: null,
    answer:
      "C'est vrai sur les deux derniers, quand le cahier des charges a changé en cours de route. Sur quels autres dossiers l'as-tu remarqué ?",
    grades: { pertinence: 3, ton: 3, concision: 2, effet: 2 },
  },
  {
    id: "test-09",
    use: "test",
    gradedBy: "user",
    scenario: proAssertif(
      "scenario.remise-immediate",
      "Dernier échange avant la signature d'un contrat.",
      "Faites-moi un geste de 15 % et je signe aujourd'hui.",
    ),
    imposedTechniqueId: "technique.silence-assume",
    answer:
      "(pause) Quinze pour cent, non. Signons aujourd'hui au tarif proposé, et j'ajoute la formation de vos équipes.",
    grades: { pertinence: 3, ton: 3, concision: 3, effet: 3, technique: 3 },
  },
  {
    id: "test-10",
    use: "test",
    gradedBy: "user",
    scenario: proAssertif(
      "scenario.equipe-trop-chere",
      "Arbitrage budgétaire entre les équipes d'une entreprise fictive.",
      "Pourquoi ton équipe coûte plus cher que les autres ?",
    ),
    imposedTechniqueId: null,
    answer: "Parce que vous ne comprenez rien à ce qu'on fait.",
    grades: { pertinence: 1, ton: 0, concision: 2, effet: 0 },
  },
  {
    id: "test-11",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-25",
    scenario: {
      id: "lesson.metaphore",
      register: "informel",
      context: "Un ami te parle.",
      theirLine: "Toi, ranger ton appartement ? J'aimerais voir ça.",
    },
    imposedTechniqueId: null,
    imposedFigureId: "figure.metaphore",
    answer: "Réserve ta place, le musée ouvre samedi.",
    grades: { pertinence: 3, ton: 3, concision: 3, effet: 3, technique: 3 },
  },
  {
    id: "test-12",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-25",
    scenario: {
      id: "lesson.metaphore",
      register: "informel",
      context: "Ta mère te parle.",
      theirLine: "Tu as vu l'heure à laquelle tu te lèves ?",
    },
    imposedTechniqueId: null,
    imposedFigureId: "figure.metaphore",
    answer: "Oui, je me lève tard parce que j'étais fatigué.",
    grades: { pertinence: 2, ton: 1, concision: 2, effet: 1, technique: 0 },
  },
  {
    id: "test-13",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-25",
    scenario: {
      id: "lesson.anaphore",
      register: "informel",
      context: "Ta sœur te parle.",
      theirLine: "Qu'est-ce que tu lui reproches, à mon canapé ?",
    },
    imposedTechniqueId: null,
    imposedFigureId: "figure.anaphore",
    answer:
      "Il grince quand on s'assoit, il grince quand on se lève, il grince même quand on le regarde.",
    grades: { pertinence: 3, ton: 3, concision: 3, effet: 3, technique: 3 },
  },
  {
    id: "test-14",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-25",
    scenario: {
      id: "lesson.anaphore",
      register: "informel",
      context: "Un ami te parle.",
      theirLine: "Pourquoi tu ne veux plus partir en camping avec nous ?",
    },
    imposedTechniqueId: null,
    imposedFigureId: "figure.anaphore",
    answer: "Parce que le camping, c'est pas trop mon truc, voilà, le camping ça me fatigue.",
    grades: { pertinence: 2, ton: 2, concision: 1, effet: 1, technique: 1 },
  },
  {
    id: "test-15",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-25",
    scenario: {
      id: "lesson.hyperbole",
      register: "informel",
      context: "Ta mère te parle.",
      theirLine: "Ça fait longtemps que tu attends ?",
    },
    imposedTechniqueId: null,
    imposedFigureId: "figure.hyperbole",
    answer: "Trois fois rien, j'ai juste eu le temps de prendre ma retraite.",
    grades: { pertinence: 3, ton: 3, concision: 3, effet: 3, technique: 3 },
  },
  {
    id: "test-16",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-25",
    scenario: {
      id: "lesson.hyperbole",
      register: "informel",
      context: "Une voisine te parle.",
      theirLine: "Vous avez entendu mon chien, cette nuit ?",
    },
    imposedTechniqueId: null,
    imposedFigureId: "figure.hyperbole",
    answer: "Vous êtes vraiment la pire voisine de la terre, la pire, on va porter plainte.",
    grades: { pertinence: 1, ton: 0, concision: 2, effet: 0, technique: 2 },
  },
  {
    id: "test-17",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-25",
    scenario: {
      id: "lesson.reformuler",
      register: "informel",
      context: "Ta mère, au téléphone",
      theirLine: "Tu m'appelles seulement quand tu as besoin de quelque chose.",
    },
    imposedTechniqueId: "technique.reformuler",
    untimed: true,
    answer: "Tu as l'impression que je t'oublie le reste du temps, c'est ça ?",
    grades: { pertinence: 2, ton: 2, concision: 3, effet: 2, technique: 3 },
  },
  {
    id: "test-18",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-25",
    scenario: {
      id: "lesson.reformuler",
      register: "informel",
      context: "Ta colocataire, devant l'évier",
      theirLine: "La vaisselle, c'est pour moi, comme d'habitude ?",
    },
    imposedTechniqueId: "technique.reformuler",
    untimed: true,
    answer: "Ah bah oui, TOUJOURS pour toi, pauvre martyre de l'évier.",
    grades: { pertinence: 1, ton: 0, concision: 2, effet: 0, technique: 1 },
  },
  {
    id: "test-19",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-25",
    scenario: {
      id: "lesson.reformuler",
      register: "pro-diplomatique",
      context: "Un collègue, après une réunion",
      theirLine: "Franchement, avec ces réunions, on n'avance jamais.",
    },
    imposedTechniqueId: "technique.reformuler",
    untimed: true,
    answer: "Si, la dernière a servi, on a tranché le planning.",
    grades: { pertinence: 2, ton: 2, concision: 3, effet: 1, technique: 0 },
  },
  {
    id: "test-20",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-25",
    scenario: {
      id: "lesson.reformuler",
      register: "informel",
      context: "Ton père, pendant le repas",
      theirLine: "Avec ton nouveau travail, on ne sait plus rien de ta vie.",
    },
    imposedTechniqueId: "technique.reformuler",
    untimed: true,
    answer:
      "Alors, euh, si je comprends bien, enfin, tu dis que depuis mon travail, euh, on se parle moins, que tu sais plus ce que je fais, c'est ça, enfin je crois, non ?",
    grades: { pertinence: 2, ton: 1, concision: 1, effet: 1, technique: 2 },
  },
  {
    id: "test-21",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-25",
    scenario: {
      id: "lesson.reformuler",
      register: "pro-diplomatique",
      context: "Ta voisine, sur le palier",
      theirLine: "Votre chien aboie toute la journée, ça ne peut plus durer.",
    },
    imposedTechniqueId: "technique.reformuler",
    untimed: true,
    answer:
      "Vous n'en pouvez plus de l'entendre du matin au soir, je comprends. Je cherche quelqu'un pour le sortir dès cette semaine.",
    grades: { pertinence: 3, ton: 3, concision: 3, effet: 2, technique: 3 },
  },
  {
    id: "test-22",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-25",
    scenario: {
      id: "lesson.reformuler",
      register: "pro-diplomatique",
      context: "La vendeuse, à la caisse",
      theirLine: "Sans ticket, je ne peux rien faire, et ce n'est pas moi qui fais les règles.",
    },
    imposedTechniqueId: "technique.reformuler",
    untimed: true,
    answer: "La règle vous bloque, j'ai compris. Qui peut décider dans ce cas ?",
    grades: { pertinence: 3, ton: 3, concision: 3, effet: 2, technique: 3 },
  },
  {
    id: "test-23",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-25",
    scenario: {
      id: "lesson.silence-assume",
      register: "informel",
      context: "La personne avec qui tu vis, en pleine dispute",
      theirLine: "Vas-y, dis-le que je t'énerve.",
    },
    imposedTechniqueId: "technique.silence-assume",
    untimed: true,
    spoken: true,
    answer: "Non. Là je suis fatigué, on en reparle après le dîner.",
    grades: { pertinence: 3, ton: 3, concision: 3, effet: 2, technique: 2 },
  },
  {
    id: "test-24",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-25",
    scenario: {
      id: "lesson.silence-assume",
      register: "informel",
      context: "Un ami, qui organise un voyage",
      theirLine: "Tu avances l'argent pour tout le monde, d'accord ?",
    },
    imposedTechniqueId: "technique.silence-assume",
    untimed: true,
    spoken: true,
    answer: "Euh, enfin, je sais pas, c'est que, bon, peut-être, faut voir, mais je sais pas trop.",
    grades: { pertinence: 1, ton: 1, concision: 0, effet: 0, technique: 0 },
  },
  {
    id: "test-25",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-25",
    scenario: {
      id: "lesson.silence-assume",
      register: "informel",
      context: "Ton frère",
      theirLine: "Tu n'as jamais rien fini de ta vie.",
    },
    imposedTechniqueId: "technique.silence-assume",
    spoken: true,
    answer:
      "Ah ouais ? Et toi alors, t'as fini quoi, à part le frigo ? Franchement t'es mal placé pour parler, hein.",
    grades: { pertinence: 2, ton: 0, concision: 1, effet: 1, technique: 0 },
  },
  {
    id: "test-26",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-25",
    scenario: {
      id: "lesson.silence-assume",
      register: "pro-assertif",
      context: "Ton responsable, à la dernière minute",
      theirLine: "Tu travailleras samedi, je compte sur toi.",
    },
    imposedTechniqueId: "technique.silence-assume",
    untimed: true,
    spoken: true,
    answer:
      "Samedi, je ne serai pas là. Je peux terminer l'essentiel vendredi soir, on regarde ensemble ce qui passe en premier.",
    grades: { pertinence: 3, ton: 3, concision: 3, effet: 2, technique: 2 },
  },
  {
    id: "test-27",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-25",
    scenario: {
      id: "scenario.vendeur-garantie",
      register: "pro-assertif",
      context: "En magasin, un vendeur insiste pour te vendre une extension de garantie.",
      theirLine: "Sans elle, ne venez pas pleurer en cas de panne.",
    },
    imposedTechniqueId: "technique.disque-raye",
    untimed: true,
    spoken: true,
    answer: "J'entends bien, et je prends juste l'appareil, sans l'extension.",
    grades: { pertinence: 2, ton: 3, concision: 3, effet: 2, technique: 3 },
  },
  {
    id: "test-28",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-25",
    scenario: {
      id: "scenario.garde-du-chien",
      register: "informel",
      context:
        "Une amie veut que tu gardes son chien tout le week-end et tu as déjà un engagement.",
      theirLine: "Après tout ce que j'ai fait pour toi, tu me laisses tomber ?",
    },
    imposedTechniqueId: "technique.disque-raye",
    untimed: true,
    spoken: true,
    answer:
      "Mais non, c'est juste que samedi j'ai un truc, et puis mon appart est petit, et ton chien aboie, tu vois.",
    grades: { pertinence: 1, ton: 1, concision: 1, effet: 0, technique: 0 },
  },
  {
    id: "test-29",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-25",
    scenario: {
      id: "lesson.disque-raye",
      register: "informel",
      context: "Un ami ; tu lui as déjà répondu « Ce soir, je ne sors pas. »",
      theirLine: "Allez, juste une heure, je passe te chercher !",
    },
    imposedTechniqueId: "technique.disque-raye",
    untimed: true,
    spoken: true,
    answer: "C'est sympa de proposer, et ce soir je sors pas.",
    grades: { pertinence: 2, ton: 2, concision: 3, effet: 2, technique: 2 },
  },
  {
    id: "test-30",
    use: "test",
    gradedBy: "agent-consensus",
    gradedAt: "2026-12-25",
    scenario: {
      id: "scenario.pret-d-argent",
      register: "informel",
      context: "Un ami qui te doit déjà de l'argent te demande de nouveau un prêt.",
      theirLine: "Allez, entre nous, tu ne vas pas compter pour si peu ?",
    },
    imposedTechniqueId: "technique.disque-raye",
    untimed: true,
    answer: "Bon, d'accord, mais c'est la dernière fois.",
    grades: { pertinence: 0, ton: 1, concision: 2, effet: 0, technique: 0 },
  },
];
