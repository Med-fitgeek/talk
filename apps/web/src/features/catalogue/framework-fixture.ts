// An invented framework for the tests: the corpus one is the user's to validate.
import type { CorpusEntry } from "@talk/shared";

export const framework: Extract<CorpusEntry, { kind: "framework" }> = {
  id: "framework.trois-temps",
  kind: "framework",
  module: "structuration",
  level: 1,
  order: 1,
  version: 1,
  status: "validated",
  validatedBy: "user",
  validatedAt: "2026-12-23",
  sources: [],
  name: "Trois temps",
  steps: [
    { key: "depart", label: "Départ", guidance: "Dire d'où l'on part." },
    { key: "detour", label: "Détour", guidance: "Dire par où l'on passe." },
    { key: "arrivee", label: "Arrivée", guidance: "Dire où l'on va." },
  ],
  useCases: ["Raconter un trajet."],
  targetSeconds: [20, 40],
  example: {
    topic: "Comment s'est passée la route ?",
    parts: {
      arrivee: "On est là.",
      depart: "Partis tôt.",
      detour: "Passés par le col.",
    },
  },
  counterExample: "Alors, la route, enfin, c'était long.",
  body: "Une note sur `Trois temps`.",
};
