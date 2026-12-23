import { z } from "zod";

import { Register } from "./content.ts";

// The "carnet de l'esprit de l'escalier" (F-23, ADR 0013). The raw text only exists in the request
// that anonymizes it: nothing but the version the learner validated is kept anywhere.

const line = z.string().trim().min(1).max(600);

/** The fields of an entry (01-repartie.md, "Carnet"), but its register. */
export const NotebookText = z.object({
  /** Place, relation, stake. */
  context: z.string().trim().min(1).max(1000),
  theirLine: line,
  myLine: line.nullable(),
  wishedLine: line.nullable(),
});
export type NotebookText = z.infer<typeof NotebookText>;

/** POST /anonymize. */
export const AnonymizeRequest = NotebookText;
export type AnonymizeRequest = NotebookText;

/** The proposal the learner corrects and validates. */
export const Anonymization = z.object({
  context: z.string().min(1),
  theirLine: z.string().min(1),
  myLine: z.string().nullable(),
  wishedLine: z.string().nullable(),
  /** The text seemed to hold confidential data, beyond names. */
  privacyFlag: z.boolean(),
});
export type Anonymization = z.infer<typeof Anonymization>;

/** POST /generate: variants of a validated notebook entry, to train on. */
export const GenerateRequest = z.object({
  exerciseType: z.literal("flash-drill"),
  register: Register,
  source: NotebookText,
});
export type GenerateRequest = z.infer<typeof GenerateRequest>;

export const VARIANT_COUNT = 3;

export const GeneratedVariants = z.object({
  variants: z.array(z.object({ context: z.string().min(1), theirLine: z.string().min(1) })),
});
export type GeneratedVariants = z.infer<typeof GeneratedVariants>;

export const AnonymizeDone = z.object({
  anonymization: Anonymization,
  promptVersion: z.string(),
  model: z.string(),
});
export type AnonymizeDone = z.infer<typeof AnonymizeDone>;

export const GenerateDone = z.object({
  variants: GeneratedVariants.shape.variants,
  promptVersion: z.string(),
  model: z.string(),
});
export type GenerateDone = z.infer<typeof GenerateDone>;
