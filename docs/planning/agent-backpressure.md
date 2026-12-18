# Agent backpressure: implementation plan

**Goal:** an agent working here gets fast, precise feedback about its own mistakes, from written rules and from tools it runs itself.

## Decisions

- Rules live in `AGENTS.md`. `CLAUDE.md` contains only `@AGENTS.md`.
- Nothing is enforced automatically yet: no Claude Code hooks, git hooks or CI.
- While working, only the touched files are tested and linted. The full `pnpm check` runs after a good chunk of work, such as a finished milestone section, and before handing over.
- Lint has errors only, no warnings. Disabling a rule needs a written reason. Lint config changes need the user's agreement once this plan is done.
- jscpd only reports. It is never part of `pnpm check`.
- Tests: many unit, some integration on real SQLite, few e2e.

## Deferred until the SDD flow and architecture are defined

- eslint-plugin-boundaries, folder order, and whether features may import each other
- A `domain` folder and its coverage target
- Claude Code hooks, git hooks, CI, and direct pushes versus pull requests

Do not move source files between folders or introduce new layers as part of this plan.

## Steps

Each batch is done by one subagent, in order. Each step ends with passing checks and at least one commit.

### Batch A: rules

- [x] 1. Create `AGENTS.md` and `CLAUDE.md`. Mention only commands that exist at that point.

### Batch B: lint

- [x] 2. Turn on typescript-eslint's type-aware rules and fix the findings. Add `pnpm check`: typecheck, lint and tests.
- [x] 3. Add eslint-plugin-sonarjs and eslint-plugin-unicorn with their recommended rules. Turn off only rules that conflict with this codebase, each with its reason in the config. Fix the rest.
- [x] 4. Add eslint-plugin-playwright for `e2e/` only and fix the findings.

### Batch C: whole-project analysis

- [x] 5. Add knip and fix the findings. Add it to `pnpm check`.
- [x] 6. Add dependency-cruiser with one rule, no import cycles. Type-only imports do not count. Add it to `pnpm check`.
- [x] 7. Add jscpd as `pnpm cpd`, report only.

### Batch D: tests

- [x] 8. Build the test database's tables from `src/db/schema.ts`, so the two cannot drift apart.
- [x] 9. Add a test that fails when a released table or column disappears, is renamed, or a table loses `localOnly`.
- [x] 10. Add unit and integration tests for existing behaviour that has none, where a failure would matter. No tests that only repeat the code.

### Batch E: Storybook

- [x] 11. Add Storybook for React and Vite with the app's styles, font, and light and dark themes. Leave the PWA and router plugins out of its build.
- [x] 12. Add stories for the existing `Button` and `Kbd`.
- [x] 13. Run stories as Vitest browser tests with accessibility checks, and add them to `pnpm check`. `pnpm test` stays fast and browser-free.

### Batch F: finish

- [x] 14. Update `AGENTS.md` and `README.md` to the final commands, including the rule that every new UI primitive gets a story.
- [x] 15. Run `pnpm check`, `pnpm build` and `pnpm e2e` on the result.

## Done when

- [x] `pnpm check` passes on a clean tree and runs types, lint, unit, integration and story tests, knip and import cycles
- [x] `pnpm build` and `pnpm e2e` still pass
- [x] A deliberate mistake of each kind is caught: a forgotten `await`, an unused export, an import cycle, a removed table, an inaccessible story
- [x] `AGENTS.md` describes only what exists
