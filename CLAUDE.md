# Talk (code)

Code for the Talk PWA. The specs live in the `specs/` git submodule (talk-specs). Read `specs/CLAUDE.md` first: its language rules, sources of truth and product rules all apply here, with every path prefixed by `specs/` (`specs/docs/pedagogy.md`, `specs/CONTEXT.md`, ...).

Run `git submodule update --init` if `specs/` is empty.

## Specs are the single source of truth

- Link to a spec; restate it only as code (schemas, types, tests).
- A change to a decision, requirement or term goes into the spec first: commit it inside `specs/` (talk-specs repo), then commit the updated submodule pointer here.
- Ticket ids (`T1.3`) come from `specs/docs/backlog.md`; requirement ids (`F-xx`, `NF-xx`) from `specs/docs/PRD.md`. Cite them in commit messages.

## Layout

The layout and each package's responsibility are in `specs/docs/architecture.md`. Conventions it does not spell out:

- Dependencies flow `shared` → `engine` / `prompts` → `web` / `api`. Imports go one way along that arrow.
- `engine` is pure: no I/O, no DOM, no clock or randomness except passed in as arguments. Build it test-first (`tdd` skill).
- Node runs the workspace's TypeScript directly (type stripping, Node 24+), so scripts such as `packages/corpus/src/cli.ts` need no build step; keep them to erasable syntax (no enums, no namespaces).
- Internal packages are consumed as TypeScript source (`"exports": "./src/index.ts"`, no build step). Import them as `@talk/<name>`.
- Corpus items live in `content/` here (ADR 0005); their schema spec is `specs/content/schemas.md`, implemented in `packages/shared/src/content.ts`. `packages/corpus` (Node only) validates them: `pnpm validate:content`, the pre-commit hook and every web build run it. The app imports validated items from `virtual:corpus`.

## Tooling

Scripts are in the root `package.json`; `pnpm check` runs everything CI should run.

- TypeScript is pinned to 6.0.x because typescript-eslint's type-aware rules support only `<6.1`. Move to 7 when typescript-eslint does.
- Strict flags live in `tsconfig.base.json`, including `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`. Fix the type; keep the flags.
- Vitest runs every package as a project from the root config. A package that needs a different environment (jsdom for `web`, the Workers pool for `api`) adds its own `vitest.config.ts`.
- The pre-commit hook (simple-git-hooks) runs lint-staged, typecheck, corpus validation and tests. After editing the hook in `package.json`, run `pnpm exec simple-git-hooks`.
- PWA behaviour (installability, offline) is covered by `pnpm --filter @talk/web test:e2e` (Playwright on the installed Google Chrome, not in the hook). The Claude desktop app's browser pane refuses every service worker, so check PWA behaviour there with the e2e tests, not by hand. Set `E2E_BASE_URL` to run them against a deployed build.
- `apps/api` routes are tested under Node through `createApp` with fake providers (`@cloudflare/vitest-pool-workers` needs Vitest 4; see ADR 0006 note). Live checks against Workers AI use `wrangler dev`, which runs the AI binding remotely on the user's account.
- Evaluation prompts (specs/docs/prompts.md) are built in `packages/prompts` and validated twice: Zod schema plus the prompt's own `check`. `pnpm test:prompts` runs the anchor tests against the real API (for one prompt: `RUN_PROMPT_TESTS=1 pnpm exec vitest run prompt-tests/<prompt>`; `EVAL_ANCHORS=id1,id2` iterates on a few anchors), either through the deployed Worker (`EVAL_API_URL`, `EVAL_APP_TOKEN`: the key stays on Cloudflare, but deploy the prompt first) or with a local `ANTHROPIC_API_KEY`. It spends API credit and about 10 calls of the daily quota; run it before merging any change to `packages/prompts` or to `EVALUATE_MODEL`. Standing approval while under the monthly cap (given by the user on 2026-12-20), but keep runs sparing: only when `specs/docs/prompts.md` requires one, never to re-check an unchanged prompt, and report the cost. Each run writes `packages/prompts/src/<prompt>/reports/<prompt>@<N>.md` (date, route, model, mean gap per criterion, grades out of tolerance): commit it with the change.
- Quotas and the spending cap (ADR 0007) live in the `UsageLedger` Durable Object. Prices are in `apps/api/src/pricing.ts`: changing `EVALUATE_MODEL` without adding its price makes `/evaluate` fail closed.
- Local secrets: `apps/api/.dev.vars` (`APP_TOKEN`, `ANTHROPIC_API_KEY`) and `apps/web/.env.local` (`VITE_API_URL`, `VITE_APP_TOKEN`), both gitignored; templates in the `.example` files. Rerun `pnpm --filter @talk/api types` after changing `apps/api/wrangler.jsonc`.
- The web app's service worker is hand-written in `apps/web/src-sw/sw.ts` (injectManifest, own tsconfig with the WebWorker lib): it precaches the shell and handles push (ADR 0008). Keep heavy imports such as Zod out of it.
- VAPID keys for push: `node apps/api/scripts/vapid-keys.mjs` prints a pair. The private half is the `VAPID_PRIVATE_KEY` secret; the public half goes to `VAPID_PUBLIC_KEY` (api) and `VITE_VAPID_PUBLIC_KEY` (web).
- `apps/web` deploys as a static-assets Worker (`talk-web`) with `pnpm --filter @talk/web run deploy`. Deploying is outward-facing: only on the user's request.
- pnpm blocks dependency install scripts: approve one with `pnpm approve-builds <pkg>` (recorded in `pnpm-workspace.yaml`).

## Skills

Project skills are in `.claude/skills/`, copied from `specs/skills/` with paths adapted. When one changes, update both copies.
