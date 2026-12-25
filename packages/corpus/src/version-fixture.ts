// A test version (ADR 0012) as corpus files, for the tests.
export const figures = Array.from({ length: 11 }, (_, i) => `f${String(i)}`);
const registers = ["pro-assertif", "pro-diplomatique", "informel", "humour", "humour"];
export const head = (kind: string, slug: string, module: string, status = "validated") =>
  `---\nid: ${kind}.${slug}\nkind: ${kind}\nmodule: ${module}\nlevel: 1\nversion: 1\nstatus: ${status}\n` +
  (status === "validated" ? "validatedBy: agent\nvalidatedAt: 2026-12-23\n" : "");

/** A complete version 1, and the figures it names. */
export function version(form = 1, used = figures.slice(0, 10)): Record<string, string> {
  const files: Record<string, string> = {};
  for (const [i, register] of registers.entries()) {
    const slug = `s${String(form)}-${String(i)}`;
    files[`scenario/${slug}.md`] =
      `${head("scenario", slug, "repartie")}form: ${String(form)}\nregister: ${register}\nsetting: travail\ncontext: C.\ntheirLine: T.\nsuggestedTechniques: []\n---\n`;
  }
  for (const i of [0, 1]) {
    const slug = `t${String(form)}-${String(i)}`;
    files[`topic/${slug}.md`] =
      `${head("topic", slug, "structuration")}form: ${String(form)}\nquestion: Q ?\ntheme: t\n---\n`;
  }
  for (let i = 0; i < 10; i++) {
    const slug = `p${String(form)}-${String(i)}`;
    files[`sentence/${slug}.md`] =
      `${head("sentence", slug, "vocabulaire")}form: ${String(form)}\nsentence: Il faut [faire] ça.\npartOfSpeech: verbe\naccepted: [a, b, c]\n---\n`;
  }
  for (const figure of used) {
    const slug = `e${String(form)}-${figure}`;
    files[`excerpt/${slug}.md`] =
      `${head("excerpt", slug, "figures")}form: ${String(form)}\ntext: X.\nfigure: figure.${figure}\n---\n`;
  }
  return files;
}
export const sheets = Object.fromEntries(
  figures.map((slug) => [
    `figure/${slug}.md`,
    `${head("figure", slug, "figures")}name: N\nfamily: analogie\ndefinition: D.\neffect: E.\noralUse: U.\nclassicExamples: [un, deux]\nconversationExamples: [un, deux]\n---\n`,
  ]),
);
