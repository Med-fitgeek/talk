import type { Plugin } from "vite";

import { type Corpus, formatErrors, loadCorpus, validatedEntries } from "./load.ts";

const VIRTUAL_ID = "virtual:corpus";
const RESOLVED_ID = `\0${VIRTUAL_ID}`;

/**
 * Validates content/ at the start of every build and serves the validated items as
 * `import corpus from "virtual:corpus"`. Any invalid item fails the build (ADR 0005).
 */
export function corpusPlugin({ contentDir }: { contentDir: string }): Plugin {
  let corpus: Corpus | null = null;

  async function validate(): Promise<Corpus> {
    const loaded = await loadCorpus(contentDir);
    if (loaded.errors.length > 0) {
      throw new Error(
        `Invalid corpus (${String(loaded.errors.length)} problems):\n${formatErrors(loaded.errors)}`,
      );
    }
    return loaded;
  }

  return {
    name: "talk-corpus",
    async buildStart() {
      corpus = await validate();
    },
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : null;
    },
    async load(id) {
      if (id !== RESOLVED_ID) return null;
      corpus ??= await validate();
      return `export default ${JSON.stringify(validatedEntries(corpus))};`;
    },
    async handleHotUpdate({ file, server }) {
      if (!file.startsWith(contentDir)) return;
      corpus = null;
      const module = server.moduleGraph.getModuleById(RESOLVED_ID);
      if (module) server.moduleGraph.invalidateModule(module);
      await validate().catch((error: unknown) => {
        server.config.logger.error(error instanceof Error ? error.message : String(error));
      });
    },
  };
}
