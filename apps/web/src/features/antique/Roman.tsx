// Roman numerals for levels and steps (design.md section 3, ADR 0016). A screen reader is given
// the number in digits. Never for grades, durations, counts or chronos. The numeral is drawn by
// CSS, so the text of the page stays the app's own sentence, digits included.
import { Fragment } from "react";

const NUMERALS = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"] as const;

export function Roman({ value }: { value: number }) {
  return (
    <>
      <span className="roman" aria-hidden="true" data-roman={NUMERALS[value] ?? value} />
      <span className="visually-hidden">{value}</span>
    </>
  );
}

/** A sentence of the app, its level numbers in Roman: "Niveau 2", "Niveaux 2 à 6". */
export function RomanLevels({ text }: { text: string }) {
  // Splits around the numbers that follow "niveau" or "niveaux", and the end of a range.
  const parts = text.split(/(?<=[Nn]iveaux? (?:\d+ à )?)(\d+)/);
  return (
    <>
      {parts.map((part, i) => (
        <Fragment key={i}>{i % 2 ? <Roman value={Number(part)} /> : part}</Fragment>
      ))}
    </>
  );
}
