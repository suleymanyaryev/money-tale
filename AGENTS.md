# Money Tale

An offline-first personal finance web app: React, Vite, TypeScript, PowerSync (local SQLite), pnpm.

- Product rules: `docs/planning/feature-scope.md`. Planned tables: `docs/planning/data-model.md`. Milestone order: `docs/milestones/README.md`
- Layouts: `docs/layouts/`. Colours and type: `docs/branding/tokens.css`
- Tables: `src/db/schema.ts`
- Code layout and import rules: `docs/architecture.md`. Where something lives: `docs/code-map.md`

## Architecture

Read `docs/architecture.md` before adding a feature. The rules are checked by `pnpm check`.

- Layers, top to bottom: `main.tsx`, `routes` and `app`, `features`, `db`, `shared`. Import only from your own layer or a lower one.
- A feature lives in `src/features/<name>` with the folders `pages`, `components`, `hooks`, `utils`, `stores` and `logic`, made only when they have a file. Imports go one way, in that order.
- `logic` is pure functions: no React, no `@/db`, no stores, no browser APIs. `stores` hold interface state only and do not import `@/db`.
- Outside a feature, import it only through its `index.ts`. Inside a feature use relative imports, never its own `index.ts`.
- All SQL and every `@powersync/*` or `kysely` import stays in `src/db`, one file per entity.
- Code that two features share and that knows no feature goes in `src/shared`, by topic.
- Routes only mount a page from a feature.

## Coding standards

Read `CODING_STANDARDS.md` when you review a change, and before a grilling or a spec that touches tabs, the browser's storage, saving, or closing something.

## Writing for people

Issues, pull requests, commit messages and reports to the user are read by a person first. Keep them short, in casual everyday English, starting with what changed. What only an agent needs goes in a "For agents" part at the end. Read `docs/agents/writing-for-people.md` before writing an issue, a pull request, or the top of a spec or ticket.

## Node and Bun

Node and Bun are installed with mise, and `mise.toml` sets their versions. Other copies may come first on the `PATH`, so before the first `node`, `pnpm` or `bun` command of a session, check that `node --version` and `bun --version` match `mise.toml`. If one does not match or is not found, run commands through mise, for example `mise exec -- pnpm check`. If mise says a version is missing, run `mise install`. A new worktree has no `node_modules`: run `pnpm install --frozen-lockfile` first.

## Checks

While working, check only what you touched:

- `pnpm typecheck` (the whole project, in well under a second)
- `bun test --isolate <test files>` (without `--isolate`, files share their stores and can fail falsely)
- `pnpm test <test files>`: the same in Vitest
- `pnpm eslint <files>`

After a good chunk of work (for example a finished milestone section) and before handing over, run `pnpm check`. It stops at the first failure and runs, cheapest first: dependency-cruiser (import cycles), knip (unused files, exports and dependencies), typecheck, unit and integration tests beside lint, and the story tests. Its workers are limited, since several agents share one laptop. Do not run it after every edit, or again when nothing has changed since it passed.

A ticket built in its own worktree tests only what it touched. The full runs (`pnpm check`, `pnpm test:fast`) happen on the integration branch, after each round of merges.

Other commands:

- `pnpm test:fast`: the unit and integration tests in Bun, for quick feedback. Its options are in `bunfig.toml`.
- `pnpm test`: the same tests in Vitest, with the app's real Vite config. This is the run that counts, and every test must pass in both.
- `pnpm format`: formats with `bun fmt`, which reads `.prettierrc.json`.
- `pnpm test:stories`: every story in headless Chrome, in both themes, with accessibility checks.
- `pnpm storybook`: starts Storybook.
- `pnpm build && pnpm e2e`: in Chrome, only when a change needs a real browser.
- `pnpm build && pnpm e2e:webkit`: the same tests in WebKit, the engine of Safari and the iPhone. Run it too when a change touches storage, tabs, backup or offline. With more than its 2 workers, tests time out.
- `pnpm build && pnpm speed`: times the built app in Chrome with 20,000 transactions. Not part of `pnpm check`. Run it when finding, the total or the list changes, on mains power (it stops on battery) and with little else running.
- `pnpm build && pnpm app:shot <address> [width]`: a light and a dark picture of a page of the built app with 20,000 transactions, such as `/lists`. Use it to look at a whole page.
- `pnpm cpd`: reports copy-pasted code in `src`. It always exits 0 and is not part of `pnpm check`. Run it when asked.

pnpm stays the package manager. Do not run `bun install` or `bun add`. Bun runs a package script before its own command of the same name, so type check with `bun check --no-script`: plain `bun check` runs the whole `pnpm check`.

Fix the cause of a failure. Do not change lint config without asking the user. Disabling a rule needs a written reason beside it.

## Tests

Write many unit tests, some integration tests on real SQLite (`src/db/test-db.ts`), and few e2e tests. Use e2e only for what needs a real browser: offline, restart, updates, several tabs, and one main flow per milestone. Tests sit beside their code as `*.test.ts(x)`. Unit tests run on 18 December 2026 at noon (`src/fixed-date.ts`), unless they set a day of their own.

## Stories

Every new UI primitive gets a `*.stories.tsx` beside it that covers its visual states. A feature component gets stories only when it has several visual states. Stories fail `pnpm check` on accessibility problems, so give icon-only buttons a name.

Story tests pass on a screen that looks wrong. After changing how a component looks, run `pnpm story:shot <part of the story id> [width] [folder of an earlier run]` and read the light and dark pictures it prints the paths of. For a look that must stay, run it before the change and give that run's folder to the next: it says which pictures differ.

## Releases

What stands under `## [Unreleased]` in `CHANGELOG.md` is what the next release delivers. An issue or spec is done only when its changes that the user can notice are there. How to write a line is at the top of that file.

- **An issue on its own, or a small change without one:** add its lines in the same commit.
- **A spec:** its tickets add no lines. After the last ticket is resolved and reviewed, hold a changelog session with the user: read the spec and the whole branch diff, propose the full list of lines for the spec, and settle it together. Commit the agreed lines on the spec's branch, before it is merged. A subagent cannot hold this session.
- **Nothing the user can notice:** add no line, and say so in the report.

Only the user makes a release (README.md, "Release it"): never run `pnpm release` without `--dry-run`, push a `v*` tag or change the version unless asked.

## Data

- Released means in a `v*` tag. Everything from before the first tag, v0.2.0, counts as released too: it was already live.
- Money is whole minor units, never floating point.
- Only `src/db` talks to PowerSync.
- Never rename or remove a released table or column, or drop a table's `localOnly` flag. PowerSync then deletes data.
- Never edit a released migration.
- When a table or column is released, add it to the list in `src/db/schema.test.ts`. Never edit an entry there to make the test pass.
- `src/db/test-db.ts` builds its tables from the schema, so a new table needs no test setup.

## Agent skills

### Issue tracker

Issues and specs live as local markdown files under `.scratch/`. See `docs/agents/issue-tracker.md`.

### Building a spec with several agents

Read `docs/agents/building-a-spec.md` before starting an implementer subagent.

### Grilling

A grilling ends only after each acceptance criterion is walked through the settled decisions as one concrete scenario: what is typed, where the cursor is, what shows. Before that, settle what these do on each new screen: a transaction dated after today, an archived row, a period that is empty or not over, no data before it, the browser's Back, phone width.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root, created when first needed. See `docs/agents/domain.md`.
