import type { ContentKind } from "@talk/shared";

import { formatErrors, loadCorpus } from "./load.ts";

// TC.5: the user's audit of a batch validated by agents (specs/docs/content-validation.md,
// sections 2.4 and 4.4): a random sample to check by hand, and a sheet to fill in.

export type AuditKind = "item" | "anchor";

const RULES: Record<AuditKind, { rate: number; min: number }> = {
  item: { rate: 0.1, min: 3 },
  anchor: { rate: 0.2, min: 2 },
};

/** How many to audit out of a batch of `total`. */
export function auditSampleSize(kind: AuditKind, total: number): number {
  const { rate, min } = RULES[kind];
  return Math.min(total, Math.max(min, Math.ceil(rate * total)));
}

/** Deterministic random numbers in [0, 1) (mulberry32), so an audit sample can be redrawn. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** `size` distinct ids drawn at random (partial Fisher-Yates). */
export function drawSample(ids: readonly string[], size: number, random: () => number): string[] {
  const pool = [...ids];
  const count = Math.min(size, pool.length);
  for (let i = 0; i < count; i++) {
    const j = i + Math.floor(random() * (pool.length - i));
    const picked = pool[j];
    const current = pool[i];
    if (picked === undefined || current === undefined) break;
    pool[i] = picked;
    pool[j] = current;
  }
  return pool.slice(0, count);
}

/** What buildAudit needs to know of an anchor. */
export interface AuditAnchor {
  id: string;
  /** Prompt the anchor belongs to, e.g. "repartie-evaluate". */
  prompt: string;
  /** "awaiting-*": written, not graded yet. */
  gradedBy: "user" | "agent-consensus" | "claude-proposal" | "awaiting-user" | "awaiting-consensus";
  gradedAt?: string;
}

export interface AuditInput {
  contentDir: string;
  /** The batch: items validated by the agent and anchors graded by consensus on this day. */
  date: string;
  seed: number;
  anchors: readonly AuditAnchor[];
  /** Only the items of this kind, and no anchors: a batch validated the same day as another. */
  kind?: ContentKind;
  /** Only the items reserved for the tests (ADR 0012), and no anchors. */
  testItems?: boolean;
}

export interface Audit {
  items: { total: number; sample: string[] };
  anchors: { total: number; sample: string[] };
  /** The sheet to fill in, in Markdown; empty when the batch is empty. */
  sheet: string;
}

export async function buildAudit(input: AuditInput): Promise<Audit> {
  const { contentDir, date, seed, anchors, kind, testItems = false } = input;
  const corpus = await loadCorpus(contentDir);
  if (corpus.errors.length > 0) {
    throw new Error(`Invalid corpus, fix it before auditing:\n${formatErrors(corpus.errors)}`);
  }
  const random = seededRandom(seed);
  const itemIds = corpus.entries
    .filter(
      (e) =>
        e.status === "validated" &&
        e.validatedBy === "agent" &&
        e.validatedAt === date &&
        (kind === undefined || e.kind === kind) &&
        // A word's `form` is its spelling; a test item's is its version number.
        (!testItems || ("form" in e && typeof e.form === "number")),
    )
    .map((e) => e.id);
  const batchAnchors = anchors.filter(
    (a) =>
      kind === undefined && !testItems && a.gradedBy === "agent-consensus" && a.gradedAt === date,
  );
  const items = drawSample(itemIds, auditSampleSize("item", itemIds.length), random);
  const sampledAnchors = drawSample(
    batchAnchors.map((a) => a.id),
    auditSampleSize("anchor", batchAnchors.length),
    random,
  );
  const promptOf = new Map(batchAnchors.map((a) => [a.id, a.prompt]));
  const result = {
    items: { total: itemIds.length, sample: items },
    anchors: { total: batchAnchors.length, sample: sampledAnchors },
  };
  if (itemIds.length + batchAnchors.length === 0) return { ...result, sheet: "" };

  const sheet = [
    `# Fiche d'audit : lot du ${date}${kind === undefined ? "" : ` (${kind})`}${testItems ? " (versions de test)" : ""}`,
    "",
    `Tirage : graine ${String(seed)}. Éléments validés par l'agent : ${String(itemIds.length)}, échantillon ${String(items.length)}. Ancrages notés par consensus : ${String(batchAnchors.length)}, échantillon ${String(sampledAnchors.length)}.`,
    "",
    "Pour chaque ligne, relis l'élément ou l'ancrage et note « juste » ou « erreur », avec une remarque en cas d'erreur.",
    "Règle (specs/docs/content-validation.md, section 5) : plus d'une erreur sur 10 éléments audités renvoie tout le lot en relecture, et la liste de contrôle est durcie avant le lot suivant.",
    "",
    "## Éléments du corpus",
    "",
    ...(items.length === 0
      ? ["Aucun élément validé par l'agent dans ce lot."]
      : [
          "| Élément | Fichier | Verdict (juste / erreur) | Remarque |",
          "|---|---|---|---|",
          ...items.map((id) => {
            const [kind = "", slug = ""] = id.split(".");
            return `| ${id} | content/${kind}/${slug}.md |  |  |`;
          }),
        ]),
    "",
    "## Ancrages",
    "",
    ...(sampledAnchors.length === 0
      ? ["Aucun ancrage noté par consensus dans ce lot."]
      : [
          "| Ancrage | Prompt | Verdict (juste / erreur) | Remarque |",
          "|---|---|---|---|",
          ...sampledAnchors.map((id) => `| ${id} | ${promptOf.get(id) ?? ""} |  |  |`),
        ]),
    "",
  ].join("\n");
  return { ...result, sheet };
}
