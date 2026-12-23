import { readFile, readdir } from "node:fs/promises";
import { basename, join, relative } from "node:path";

import {
  CONTENT_KINDS,
  ContentItem,
  type ContentKind,
  type CorpusEntry,
  type ValidatedBy,
} from "@talk/shared";
import { parse as parseYaml } from "yaml";

// Loads content/<kind>/<slug>.md, validates every item (ADR 0005) and the links between them.
// Every problem is collected, so one run lists them all.

export interface CorpusError {
  file: string;
  message: string;
}

export interface Corpus {
  entries: CorpusEntry[];
  errors: CorpusError[];
}

export const SOURCES_FILE = "SOURCES.md";
/** Review and audit reports (specs/docs/content-validation.md, section 6); never loaded as items. */
export const REVIEWS_DIR = "reviews";

export async function loadCorpus(contentDir: string): Promise<Corpus> {
  const errors: CorpusError[] = [];
  const sourceKeys = await readSourceKeys(join(contentDir, SOURCES_FILE), errors);
  const entries: CorpusEntry[] = [];

  for (const dirent of await readdir(contentDir, { withFileTypes: true })) {
    const path = join(contentDir, dirent.name);
    if (dirent.isFile()) {
      if (dirent.name !== SOURCES_FILE && dirent.name !== "README.md") {
        errors.push({ file: dirent.name, message: "Unexpected file: items go in content/<kind>/" });
      }
      continue;
    }
    if (dirent.name === REVIEWS_DIR) continue;
    if (!isKind(dirent.name)) {
      errors.push({
        file: dirent.name,
        message: `Unknown kind folder; use one of: ${CONTENT_KINDS.join(", ")}`,
      });
      continue;
    }
    for (const file of (await readdir(path)).sort()) {
      const filePath = join(path, file);
      const label = relative(contentDir, filePath);
      if (!file.endsWith(".md")) {
        errors.push({ file: label, message: "Only .md files are allowed" });
        continue;
      }
      const entry = parseItem(label, await readFile(filePath, "utf8"), dirent.name, errors);
      if (entry) entries.push(entry);
    }
  }

  checkLinks(entries, sourceKeys, errors);
  checkOrders(entries, errors);
  return { entries, errors };
}

/** Items the app may embed: only validated ones (ADR 0005). */
export function validatedEntries(corpus: Corpus): CorpusEntry[] {
  return corpus.entries.filter((entry) => entry.status === "validated");
}

/** How many validated items each validator accepted (ADR 0009). */
export function validationCounts(corpus: Corpus): Record<ValidatedBy, number> {
  const counts: Record<ValidatedBy, number> = { user: 0, agent: 0 };
  for (const entry of validatedEntries(corpus)) {
    if (entry.validatedBy) counts[entry.validatedBy] += 1;
  }
  return counts;
}

export function formatErrors(errors: CorpusError[]): string {
  return errors.map((error) => `  ${error.file}: ${error.message}`).join("\n");
}

export function parseItem(
  file: string,
  text: string,
  kindFolder: ContentKind,
  errors: CorpusError[],
): CorpusEntry | null {
  const match = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)([\s\S]*)$/.exec(text);
  if (!match) {
    errors.push({ file, message: "Missing YAML header between --- lines" });
    return null;
  }
  const [, header = "", body = ""] = match;
  let data: unknown;
  try {
    data = parseYaml(header, { uniqueKeys: true });
  } catch (error) {
    errors.push({
      file,
      message: `Invalid YAML: ${error instanceof Error ? error.message : String(error)}`,
    });
    return null;
  }
  const parsed = ContentItem.safeParse(data);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const where = issue.path.length > 0 ? issue.path.join(".") : "(root)";
      errors.push({ file, message: `${where}: ${issue.message}` });
    }
    return null;
  }
  const item = parsed.data;
  const slug = basename(file, ".md");
  if (item.kind !== kindFolder) {
    errors.push({ file, message: `kind "${item.kind}" is in the "${kindFolder}" folder` });
  }
  if (item.id !== `${item.kind}.${slug}`) {
    errors.push({
      file,
      message: `id must be "${item.kind}.${slug}" to match the file, found "${item.id}"`,
    });
  }
  return { ...item, body: body.trim() };
}

function checkLinks(entries: CorpusEntry[], sourceKeys: Set<string>, errors: CorpusError[]) {
  const byId = new Map<string, CorpusEntry>();
  for (const entry of entries) {
    const file = fileOf(entry);
    if (byId.has(entry.id)) errors.push({ file, message: `Duplicate id ${entry.id}` });
    byId.set(entry.id, entry);
    for (const source of entry.sources) {
      if (!sourceKeys.has(source)) {
        errors.push({
          file,
          message: `Unknown source "${source}": add it to content/${SOURCES_FILE}`,
        });
      }
    }
  }
  for (const entry of entries) {
    if (entry.kind !== "figure") continue;
    for (const id of entry.overlaps) {
      // A draft target is fine: a card only offers the figures the app embeds.
      if (byId.get(id)?.kind !== "figure") {
        errors.push({ file: fileOf(entry), message: `overlaps: no figure "${id}"` });
      }
    }
  }
  for (const entry of entries) {
    if (entry.kind !== "excerpt") continue;
    const target = byId.get(entry.figure);
    if (target?.kind !== "figure") {
      errors.push({ file: fileOf(entry), message: `figure: no figure "${entry.figure}"` });
    } else if (entry.status === "validated" && target.status !== "validated") {
      errors.push({
        file: fileOf(entry),
        message: `figure: "${entry.figure}" is not validated yet`,
      });
    }
  }
  for (const entry of entries) {
    if (entry.kind !== "technique" || entry.requires === undefined) continue;
    const target = byId.get(entry.requires);
    if (target?.kind !== "framework") {
      errors.push({ file: fileOf(entry), message: `requires: no framework "${entry.requires}"` });
    } else if (entry.status === "validated" && target.status !== "validated") {
      errors.push({
        file: fileOf(entry),
        message: `requires: "${entry.requires}" is not validated yet`,
      });
    }
  }
  for (const entry of entries) {
    if (entry.kind !== "scenario") continue;
    for (const id of entry.suggestedTechniques) {
      const target = byId.get(id);
      if (target?.kind !== "technique") {
        errors.push({ file: fileOf(entry), message: `suggestedTechniques: no technique "${id}"` });
      } else if (entry.status === "validated" && target.status !== "validated") {
        // A validated item ships in the app, so everything it points to must ship too.
        errors.push({
          file: fileOf(entry),
          message: `suggestedTechniques: "${id}" is not validated yet`,
        });
      }
    }
  }
}

async function readSourceKeys(path: string, errors: CorpusError[]): Promise<Set<string>> {
  let text: string;
  try {
    text = await readFile(path, "utf8");
  } catch {
    errors.push({ file: SOURCES_FILE, message: "Missing: every corpus needs its sources list" });
    return new Set();
  }
  // Table rows whose first cell is a key in backticks: | `lexique` | ... |
  return new Set([...text.matchAll(/^\|\s*`([^`]+)`\s*\|/gm)].map((m) => m[1] ?? ""));
}

function fileOf(entry: CorpusEntry): string {
  return join(entry.kind, `${entry.id.slice(entry.kind.length + 1)}.md`);
}

function isKind(name: string): name is ContentKind {
  return (CONTENT_KINDS as readonly string[]).includes(name);
}

/** `order` is unique per module and level (specs/content/schemas.md). */
function checkOrders(entries: CorpusEntry[], errors: CorpusError[]) {
  const seen = new Map<string, string>();
  for (const entry of entries) {
    if (entry.order === undefined) continue;
    const key = `${entry.module}/${String(entry.level)}/${String(entry.order)}`;
    const other = seen.get(key);
    if (other) {
      errors.push({
        file: fileOf(entry),
        message: `order ${String(entry.order)} is already used by ${other} in ${entry.module} level ${String(entry.level)}`,
      });
    } else {
      seen.set(key, entry.id);
    }
  }
}
