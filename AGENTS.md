# Money Tale

An offline-first personal finance web app: React, Vite, TypeScript, PowerSync (local SQLite), pnpm.

- Agreed product rules and milestone order: `docs/milestones/README.md`
- Layouts: `docs/layouts/`. Colours and type: `docs/branding/tokens.css`
- Tables: `src/db/schema.ts`

## Checks

While working, check only what you touched:

- `pnpm vitest run <test files>`
- `pnpm eslint <files>`

After a good chunk of work (for example a finished milestone section) and before handing over, run `pnpm check`. It runs dependency-cruiser (import cycles), knip (unused files, exports and dependencies), typecheck, tests and lint, cheapest first, and stops at the first failure.

Do not run it after every edit, or again when nothing has changed since it passed.

`pnpm cpd` only reports copy-pasted code in `src`, always exits 0, and is not part of `pnpm check`. Run it when asked.

Run `pnpm build && pnpm e2e` only when a change touches something that needs a real browser.

Fix the cause of a failure. Do not change lint config without asking the user. Disabling a rule needs a written reason beside it.

## Tests

Write many unit tests, some integration tests on real SQLite (`src/db/test-db.ts`), and few e2e tests. Use e2e only for what needs a real browser: offline, restart, updates, several tabs, and one main flow per milestone. Tests sit beside their code as `*.test.ts(x)`.

## Data

- Money is whole minor units, never floating point.
- Only `src/db` talks to PowerSync.
- Never rename or remove a released table or column, or drop a table's `localOnly` flag. PowerSync then deletes data.
- Never edit a released migration.
