// F-23, ADR 0013: the "carnet de l'esprit de l'escalier". A real situation is typed, anonymized,
// checked by the learner, then turned into three drills. What was typed stays in this screen's
// memory until the learner validates: nothing raw is stored or logged.
import { variantId } from "@talk/engine";
import {
  Anonymization,
  type AnswerMode,
  type CorpusEntry,
  type EscalierEntry,
  NotebookText,
  type NewEscalierEntry,
  type Register,
} from "@talk/shared";
import { type SyntheticEvent, useRef, useState } from "react";

import { type ApiClient, ApiError, api } from "../../api/client.ts";
import { messages } from "../../i18n/index.ts";
import { useOnline } from "../../network/useOnline.ts";
import type { Store } from "../../storage/index.ts";
import { ExerciseFrame } from "../exercise/ExerciseFrame.tsx";
import { DrillScreen } from "../flash-drill/DrillScreen.tsx";
import { FieldReminder } from "../privacy/PrivacyNotice.tsx";

const t = messages.notebook;

const FIELDS = ["context", "theirLine", "myLine", "wishedLine"] as const;
type Field = (typeof FIELDS)[number];
type Draft = Record<Field, string> & { register: Register };
const EMPTY: Draft = {
  context: "",
  theirLine: "",
  myLine: "",
  wishedLine: "",
  register: "pro-assertif",
};
const REGISTERS: Register[] = ["pro-assertif", "pro-diplomatique", "informel", "humour"];
const MAX_LENGTH: Record<Field, number> = {
  context: 1000,
  theirLine: 600,
  myLine: 600,
  wishedLine: 600,
};

type Step =
  | { kind: "list" }
  | { kind: "write" }
  | { kind: "check"; privacyFlag: boolean }
  | { kind: "play"; entry: EscalierEntry };

export interface NotebookScreenProps {
  corpus: readonly CorpusEntry[];
  level: number;
  entries: readonly EscalierEntry[];
  onAdd: (entry: NewEscalierEntry) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  answerMode: AnswerMode;
  onAnswerModeChange: (mode: AnswerMode) => void;
  store: Pick<Store, "addAttempt" | "updateAttempt">;
  client?: Pick<ApiClient, "anonymize" | "generate" | "transcribe" | "evaluate">;
  newKey?: () => string;
}

/** The text of a draft, its empty optional fields left out; null while a required one is missing. */
function textOf({ context, theirLine, myLine, wishedLine }: Draft): NotebookText | null {
  const optional = (value: string) => (value.trim() === "" ? null : value);
  return (
    NotebookText.safeParse({
      context,
      theirLine,
      myLine: optional(myLine),
      wishedLine: optional(wishedLine),
    }).data ?? null
  );
}

function draftOf(proposal: Anonymization, register: Register): Draft {
  const { context, theirLine, myLine, wishedLine } = Anonymization.parse(proposal);
  return { context, theirLine, myLine: myLine ?? "", wishedLine: wishedLine ?? "", register };
}

export function NotebookScreen({
  corpus,
  level,
  entries,
  onAdd,
  onDelete,
  answerMode,
  onAnswerModeChange,
  store,
  client = api,
  newKey = () => crypto.randomUUID(),
}: NotebookScreenProps) {
  const online = useOnline();
  const [step, setStep] = useState<Step>({ kind: "list" });
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const text = textOf(draft);
  /** Changes when the form is left: a call that answers later is dropped. */
  const form = useRef(0);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setFailure(null);
    const started = form.current;
    try {
      await action();
    } catch (error: unknown) {
      if (started !== form.current) return;
      // The name only: an error could quote the text (NF-04).
      console.error("The notebook call failed", error instanceof Error ? error.name : "");
      setFailure(failureMessage(error));
    }
    setBusy(false);
  }

  function anonymize(event: SyntheticEvent) {
    event.preventDefault();
    if (!text) return;
    void run(async () => {
      const started = form.current;
      const { anonymization } = await client.anonymize(text);
      if (started !== form.current) return;
      // The proposal replaces what was typed: the raw text is gone from here on.
      setDraft(draftOf(anonymization, draft.register));
      setStep({ kind: "check", privacyFlag: anonymization.privacyFlag });
    });
  }

  function save(event: SyntheticEvent) {
    event.preventDefault();
    if (!text) return;
    const { register } = draft;
    void run(async () => {
      const started = form.current;
      const { variants } = await client.generate({
        exerciseType: "flash-drill",
        register,
        source: text,
      });
      if (started !== form.current) return;
      const key = newKey();
      await onAdd({
        ...text,
        register,
        variants: variants.map((variant, i) => ({ id: variantId(key, i), ...variant })),
        anonymizedAt: new Date(),
      });
      setDraft(EMPTY);
      setStep({ kind: "list" });
    });
  }

  function cancel() {
    form.current += 1;
    setBusy(false);
    setDraft(EMPTY);
    setFailure(null);
    setStep({ kind: "list" });
  }

  if (step.kind === "play") {
    return (
      <ExerciseFrame quitLabel={t.backToList} onQuit={cancel}>
        <DrillScreen
          // Only the variants of this entry.
          corpus={corpus.filter((entry) => entry.kind !== "scenario")}
          notebook={[step.entry]}
          level={level}
          answerMode={answerMode}
          onAnswerModeChange={onAnswerModeChange}
          store={store}
          client={client}
        />
      </ExerciseFrame>
    );
  }

  if (step.kind === "write" || step.kind === "check") {
    const checking = step.kind === "check";
    return (
      <ExerciseFrame quitLabel={t.backToList} onQuit={cancel}>
        <section className="card" aria-labelledby="notebook-title">
          <h1 id="notebook-title">{checking ? t.checkTitle : t.writeTitle}</h1>
          <p className="notice">{checking ? t.checkHint : t.warning}</p>
          {step.kind === "check" && step.privacyFlag && <p role="alert">{t.privacyFlag}</p>}
          <form onSubmit={checking ? save : anonymize} autoComplete="off">
            {FIELDS.map((field) => (
              <label key={field} className="field">
                <span>{t.fields[field]}</span>
                <textarea
                  rows={field === "context" ? 3 : 2}
                  maxLength={MAX_LENGTH[field]}
                  required={field === "context" || field === "theirLine"}
                  aria-describedby={`notebook-${field}`}
                  disabled={busy}
                  value={draft[field]}
                  onChange={(event) => {
                    setDraft({ ...draft, [field]: event.target.value });
                  }}
                />
                <FieldReminder id={`notebook-${field}`} />
              </label>
            ))}
            <label className="field">
              <span>{t.register}</span>
              <select
                disabled={busy}
                value={draft.register}
                onChange={(event) => {
                  setDraft({ ...draft, register: event.target.value as Register });
                }}
              >
                {REGISTERS.map((register) => (
                  <option key={register} value={register}>
                    {messages.flashDrill.register[register]}
                  </option>
                ))}
              </select>
            </label>
            {failure && <p role="alert">{failure}</p>}
            {!online && <p className="hint">{t.needsNetwork}</p>}
            {busy ? (
              <p role="status" className="status loading">
                {checking ? t.generating : t.anonymizing}
              </p>
            ) : (
              <div className="actions">
                <button type="submit" className="button" disabled={!online || !text}>
                  {checking ? t.validate : t.anonymize}
                </button>
                <button type="button" className="button button-secondary" onClick={cancel}>
                  {t.cancel}
                </button>
              </div>
            )}
          </form>
        </section>
      </ExerciseFrame>
    );
  }

  return (
    <section className="card notebook" aria-labelledby="notebook-title">
      <h1 id="notebook-title">{t.title}</h1>
      <p>{t.intro}</p>
      {!online && <p className="hint">{t.needsNetwork}</p>}
      {failure && <p role="alert">{failure}</p>}
      {entries.length === 0 && <p className="hint">{t.empty}</p>}
      {entries.map((entry) => (
        <details key={entry.id} className="attempt">
          <summary>
            <span className="label">{entry.theirLine}</span>
            <span className="attempt-date">{date.format(entry.createdAt)}</span>
          </summary>
          <p className="tag">{messages.flashDrill.register[entry.register]}</p>
          {FIELDS.map(
            (field) =>
              entry[field] !== null && (
                <p key={field}>
                  <span className="label">{t.fields[field]} : </span>
                  {entry[field]}
                </p>
              ),
          )}
          <h3>{t.variants}</h3>
          <ol>
            {entry.variants.map((variant) => (
              <li key={variant.id}>
                {variant.context} <q>{variant.theirLine}</q>
              </li>
            ))}
          </ol>
          {deleting === entry.id ? (
            <>
              <p role="alert">{t.confirmDelete}</p>
              <div className="actions">
                <button
                  type="button"
                  className="button"
                  onClick={() => {
                    void run(async () => {
                      await onDelete(entry.id);
                      setDeleting(null);
                    });
                  }}
                >
                  {t.confirm}
                </button>
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => {
                    setDeleting(null);
                  }}
                >
                  {t.cancel}
                </button>
              </div>
            </>
          ) : (
            <div className="actions">
              <button
                type="button"
                className="button"
                onClick={() => {
                  setStep({ kind: "play", entry });
                }}
              >
                {t.train}
              </button>
              <button
                type="button"
                className="button button-secondary"
                onClick={() => {
                  setDeleting(entry.id);
                }}
              >
                {t.delete}
              </button>
            </div>
          )}
        </details>
      ))}
      <div className="foot">
        <button
          type="button"
          className="button"
          disabled={!online}
          onClick={() => {
            setStep({ kind: "write" });
          }}
        >
          {t.add}
        </button>
      </div>
    </section>
  );
}

const date = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", dateStyle: "short" });

function failureMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === "daily_claude_quota_exceeded" && error.resetsOn) {
      return t.quota(error.resetsOn);
    }
    if (error.code === "monthly_budget_exceeded" && error.resetsOn) {
      return t.budget(error.resetsOn);
    }
  }
  return t.failed;
}
