# Money Tale

An offline-first personal finance web app: React, Vite, TypeScript, PowerSync (local SQLite), pnpm.

- Product rules: `docs/planning/feature-scope.md`. Planned tables: `docs/planning/data-model.md`. Milestone order: `docs/milestones/README.md`
- Layouts: `docs/layouts/`. Colours and type: `docs/branding/tokens.css`
- Tables: `src/db/schema.ts`
- Code layout and import rules: `docs/architecture.md`

## Architecture

Read `docs/architecture.md` before adding a feature. The rules are checked by `pnpm check`.

- Layers, top to bottom: `main.tsx`, `routes` and `app`, `features`, `db`, `shared`. Import only from your own layer or a lower one.
- A feature lives in `src/features/<name>` with the folders `pages`, `components`, `hooks`, `utils`, `stores` and `logic`, made only when they have a file. Imports go one way, in that order.
- `logic` is pure functions: no React, no `@/db`, no stores, no browser APIs. `stores` hold interface state only and do not import `@/db`.
- Outside a feature, import it only through its `index.ts`. Inside a feature use relative imports, never its own `index.ts`.
- All SQL and every `@powersync/*` or `kysely` import stays in `src/db`, one file per entity.
- Code that two features share and that knows no feature goes in `src/shared`, by topic.
- Routes only mount a page from a feature.

## Code rules

- No abstraction, helper or generic layer used in only one place. This is against overengineering, not against organizing code: split a long component or hook into well-named components and hooks when it reads better or keeps state close to where it is used, even when each is used once.
- Inline abstractions that only fit today's cases and will likely leak later.
- Keep one simple flow together; no jumping across files or functions.
- Plain over clever; match the surrounding code.
- No handling for rare edge cases the project ignores elsewhere.
- No features, options or configurability the spec doesn't ask for.
- React Compiler memoizes components. Use `useMemo` or `useCallback` only when an effect needs a stable value, never for speed.
- Style with Tailwind utility classes. Write CSS by hand only when Tailwind has no way to do it.

## Comments

- Comment only non-obvious reasons: why the code is this way, not what it does.
- Do not write a comment that describes what a function or method does. Make the names and the code say it.
- Keep a needed comment short. Every comment has to be updated with the code, and a stale one misleads.

## Checks

While working, check only what you touched:

- `pnpm vitest run <test files>`
- `pnpm eslint <files>`

After a good chunk of work (for example a finished milestone section) and before handing over, run `pnpm check`. It stops at the first failure and runs, cheapest first: dependency-cruiser (import cycles), knip (unused files, exports and dependencies), typecheck, unit and integration tests, lint, and the story tests. Do not run it after every edit, or again when nothing has changed since it passed.

Other commands:

- `pnpm test`: the fast unit and integration tests, with no browser.
- `pnpm test:stories`: every story in headless Chrome, in both themes, with accessibility checks.
- `pnpm storybook`: starts Storybook.
- `pnpm build && pnpm e2e`: only when a change needs a real browser.
- `pnpm cpd`: reports copy-pasted code in `src`. It always exits 0 and is not part of `pnpm check`. Run it when asked.

Fix the cause of a failure. Do not change lint config without asking the user. Disabling a rule needs a written reason beside it.

## Tests

Write many unit tests, some integration tests on real SQLite (`src/db/test-db.ts`), and few e2e tests. Use e2e only for what needs a real browser: offline, restart, updates, several tabs, and one main flow per milestone. Tests sit beside their code as `*.test.ts(x)`.

## Stories

Every new UI primitive gets a `*.stories.tsx` beside it that covers its visual states. A feature component gets stories only when it has several visual states. Stories fail `pnpm check` on accessibility problems, so give icon-only buttons a name.

## Data

- Money is whole minor units, never floating point.
- Only `src/db` talks to PowerSync.
- Never rename or remove a released table or column, or drop a table's `localOnly` flag. PowerSync then deletes data.
- Never edit a released migration.
- When a table or column is released, add it to the list in `src/db/schema.test.ts`. Never edit an entry there to make the test pass.
- `src/db/test-db.ts` builds its tables from the schema, so a new table needs no test setup.

## Agent skills

### Issue tracker

Issues and specs live as local markdown files under `.scratch/`. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root, created when first needed. See `docs/agents/domain.md`.
