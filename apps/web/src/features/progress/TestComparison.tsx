// The tests side by side, indicator by indicator (F-55, ADR 0012). Delay and speaking rate are
// compared only between tests answered in the same mode.
import type { AnswerMode, Assessment, AssessmentScores } from "@talk/shared";

import { messages } from "../../i18n/index.ts";
import { format } from "./formats.ts";

const t = messages.progress;

interface Scored {
  assessment: Assessment;
  scores: AssessmentScores;
  date: Date;
}

const date = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

export function TestComparison({ assessments }: { assessments: readonly Assessment[] }) {
  const tests = assessments
    .flatMap((assessment): Scored[] =>
      assessment.scores && assessment.completedAt
        ? [{ assessment, scores: assessment.scores, date: assessment.completedAt }]
        : [],
    )
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  const measured = (value: number | null, show: (v: number) => string) =>
    value === null ? messages.flashDrill.unmeasured : show(value);
  const right = ({ correct, total }: { correct: number; total: number }) =>
    messages.assessment.right(correct, total);

  const rows: [string, (s: AssessmentScores) => string, AnswerMode?][] = [
    ...(["pertinence", "ton", "concision", "effet", "rapidite"] as const).map(
      (name): [string, (s: AssessmentScores) => string] => [
        messages.feedback.criteria[name],
        (s) => measured(s.repartie[name], format.grade),
      ],
    ),
    [messages.assessment.structure, (s) => format.grade(s.structure)],
    ...(["voice", "text"] as const).flatMap(
      (mode): [string, (s: AssessmentScores) => string, AnswerMode][] => [
        [t.latency[mode], (s) => measured(s.latencyMs, format.delay), mode],
        ...(mode === "voice"
          ? [
              [
                messages.assessment.rate,
                (s: AssessmentScores) => measured(s.wordsPerMinute, format.rate),
                mode,
              ] satisfies [string, (s: AssessmentScores) => string, AnswerMode],
            ]
          : []),
      ],
    ),
    [messages.assessment.sentences, (s) => right(s.sentences)],
    [messages.assessment.excerpts, (s) => right(s.excerpts)],
  ];

  return (
    <section className="card" aria-labelledby="comparison-title">
      <h2 id="comparison-title">{t.tests}</h2>
      {tests.length === 0 ? (
        <p className="hint">{t.noTest}</p>
      ) : (
        rows.map(([label, value, mode]) => {
          const compared = tests.filter((x) => !mode || x.assessment.answerMode === mode);
          if (compared.length === 0) return null;
          return (
            <table key={label}>
              <caption>{label}</caption>
              <tbody>
                {compared.map(({ assessment, scores, date: at }) => (
                  <tr key={assessment.id}>
                    <th scope="row">
                      {t.testName(assessment.kind, date.format(at), assessment.answerMode)}
                    </th>
                    <td>{value(scores)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          );
        })
      )}
    </section>
  );
}
