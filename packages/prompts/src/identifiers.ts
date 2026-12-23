/** Contact details no generated text may hold: what a schema and a model's goodwill cannot ensure. */
const PATTERNS = [
  /[\w.+-]+@[\w-]+\.\w+/, // email
  /(?:\+33|\b0)\s?[1-9](?:[\s.-]?\d{2}){4}\b/, // French phone number
  /\b(?:https?:\/\/|www\.)\S+/,
  /\b[A-Z]{2}\d{2}(?:\s?\d{4}){4,}/, // IBAN
];

export function holdsContactDetail(text: string): boolean {
  return PATTERNS.some((pattern) => pattern.test(text));
}
