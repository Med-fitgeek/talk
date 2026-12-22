// Rubric production-v1, copied from specs/docs/rubrics/production.md. rubric.test.ts fails if the
// two drift apart: change the spec first, then this file, then bump the prompt version.

export const PRODUCTION_RUBRIC_VERSION = "production-v1";

export interface ProductionCriterion {
  key: "exactitude" | "naturel" | "registre";
  title: string;
  question: string;
  levels: [string, string, string, string];
}

export const PRODUCTION_RUBRIC: ProductionCriterion[] = [
  {
    key: "exactitude",
    title: "Exactitude",
    question: "Le mot est-il employé dans son sens, ou la figure est-elle bien construite ?",
    levels: [
      "Faux sens, ou figure absente",
      "Approximatif, ou figure confondue avec une figure voisine",
      "Correct",
      "Correct et dans sa nuance la plus juste",
    ],
  },
  {
    key: "naturel",
    title: "Naturel",
    question: "",
    levels: [
      "Phrase artificielle, construite autour du mot",
      "Plausible mais forcée",
      "Naturelle",
      "Naturelle et utilisable telle quelle à l'oral",
    ],
  },
  {
    key: "registre",
    title: "Registre",
    question: "",
    levels: [
      "Registre contradictoire avec le mot ou le contexte",
      "Décalé",
      "Cohérent",
      "Cohérent et adapté au contexte demandé",
    ],
  },
];
