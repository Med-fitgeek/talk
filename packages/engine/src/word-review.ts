// T2.4a, F-40: vocabulary review cards, graded without Claude ("Correction des cartes" in
// specs/docs/modules/03-vocabulaire.md). The word-to-definition card is self-rated.
import { comparable } from "./comparable.ts";
import type { ReviewGrade } from "./review.ts";

/** Card types of a word in ReviewState. */
export const DEFINITION_TO_WORD = "definition-to-word";
export const WORD_TO_DEFINITION = "word-to-definition";
/** "Mot plus précis": the word that replaces the vague one of its sentence, graded like a typed word. */
export const PRECISE_WORD = "precise-word";

/** The typed word is right when it matches the form, ignoring case, accents, apostrophe shape, ligatures and outer spaces. */
export function gradeTypedWord(form: string, answer: string): ReviewGrade {
  return comparable(answer) === comparable(form) ? "good" : "again";
}
