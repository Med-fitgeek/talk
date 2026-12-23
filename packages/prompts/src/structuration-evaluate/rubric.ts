// Rubric structuration-v1, copied from specs/docs/rubrics/structuration.md. rubric.test.ts fails if
// the two drift apart: change the spec first, then this file, then bump the prompt version.

export const STRUCTURATION_RUBRIC_VERSION = "structuration-v1";

export interface StructurationCriterion {
  key: "cadre" | "clarte" | "appuis" | "concision" | "enchainements";
  title: string;
  question: string;
  levels: [string, string, string, string];
}

export const STRUCTURATION_RUBRIC: StructurationCriterion[] = [
  {
    key: "cadre",
    title: "Respect du cadre",
    question: "Toutes les parties du cadre sont-elles présentes, dans l'ordre ?",
    levels: [
      "Cadre non reconnaissable",
      "Une partie sur deux environ",
      "Toutes les parties, avec une faible ou mal placée",
      "Toutes les parties, bien identifiables, dans l'ordre",
    ],
  },
  {
    key: "clarte",
    title: "Clarté du message principal",
    question: "",
    levels: [
      "Impossible de dire ce que l'apprenant défend",
      "Le message se devine",
      "Le message est énoncé",
      "Le message est énoncé d'emblée et repris en conclusion",
    ],
  },
  {
    key: "appuis",
    title: "Qualité des appuis",
    question: "Raisons, exemples, faits ou arguments selon le cadre.",
    levels: ["Absents", "Vagues ou génériques", "Concrets", "Concrets, pertinents et frappants"],
  },
  {
    key: "concision",
    title: "Concision et respect du temps",
    question: "",
    levels: [
      "Hors temps de plus de 50 %, ou très délayé",
      "Délayé",
      "Dans le temps, quelques longueurs",
      "Dans le temps, aucune phrase superflue",
    ],
  },
  {
    key: "enchainements",
    title: "Enchaînements",
    question: "Transitions entre les parties.",
    levels: [
      "Juxtaposition sans lien",
      "Liens maladroits ou répétitifs (« et après », « du coup »)",
      "Liens corrects",
      "Liens précis et variés (connecteurs logiques adaptés)",
    ],
  },
];
