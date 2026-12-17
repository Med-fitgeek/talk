// Rubric repartie-v1, copied from specs/docs/rubrics/repartie.md. rubric.test.ts fails if the
// two drift apart: change the spec first, then this file, then bump the prompt version.

export const RUBRIC_VERSION = "repartie-v1";

export interface RubricCriterion {
  key: "pertinence" | "ton" | "concision" | "effet" | "technique";
  title: string;
  question: string;
  levels: [string, string, string, string];
}

// Rapidité (criterion 2) is measured by the app and never shown to the evaluator.
export const RUBRIC: RubricCriterion[] = [
  {
    key: "pertinence",
    title: "Pertinence",
    question: "La réponse répond-elle vraiment à ce qui a été dit, sans esquive involontaire ?",
    levels: [
      "Hors sujet ou absence de réponse",
      "En rapport, mais passe à côté de l'enjeu",
      "Répond à l'enjeu",
      "Répond à l'enjeu et reprend l'avantage (recadre, renvoie, conclut)",
    ],
  },
  {
    key: "ton",
    title: "Ton",
    question: "Le ton correspond-il au registre demandé ?",
    levels: [
      "Contre-productif : agressif au travail, cassant en informel, blessant",
      "Inadapté (trop défensif, trop soumis, trop sec)",
      "Adapté au registre",
      "Adapté et maîtrisé : ferme et courtois, ou léger et juste",
    ],
  },
  {
    key: "concision",
    title: "Concision",
    question: "",
    levels: [
      "Confus ou très long",
      "Compréhensible mais délayé",
      "Court et clair",
      "Une à deux phrases, chaque mot porte",
    ],
  },
  {
    key: "effet",
    title: "Effet",
    question: "Quel effet probable sur l'interlocuteur et sur l'auditoire ?",
    levels: [
      "Affaiblit la position de l'apprenant",
      "Neutre",
      "Renforce sa position ou désamorce",
      "Mémorable : fait mouche, retourne la situation ou fait rire à bon escient",
    ],
  },
  {
    key: "technique",
    title: "Technique (seulement quand une technique est imposée)",
    question: "",
    levels: [
      "Technique absente",
      "Technique tentée mais mal appliquée",
      "Technique appliquée",
      "Technique appliquée avec naturel",
    ],
  },
];
