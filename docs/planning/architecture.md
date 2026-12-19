# Architecture: implementation plan

**Goal:** the code is grouped by feature, every file has one obvious home, and the import rules are checked by `pnpm check`.

**Status:** agreed on 2026-12-19.

## Decisions

- Layers, top to bottom: `main.tsx`, `routes`, `app` → `features` → `db` → `shared`. A file imports only from its own layer or a lower one.
- `src/routes` holds thin files: a route mounts a page from a feature and nothing else.
- All SQL stays in `src/db`, one file per entity.
- A feature is imported from outside only through its `index.ts`. Features may import each other this way, with no cycles.
- Every feature uses the same folders, created only when they have a file: `pages`, `components`, `hooks`, `utils`, `stores`, `logic`. `index.ts` and `commands.ts` sit at the feature root.
- Inside a feature imports go one way: `pages → components → hooks → utils → stores → logic`.
- `logic` holds the feature's rules as pure functions: no React, no `db`, no stores, no browser APIs. It imports only `shared`.
- `utils` holds helpers with side effects: saving through `@/db`, browser APIs, changing a store.
- `stores` holds small Zustand stores for interface state only, never database rows. A store file contains only the store; the functions that change it live in `utils`. There is no global store and there are no slices.
- Inside a feature imports are relative. Across a border they use `@/`.
- `shared` is grouped by topic (`ui`, `commands`, `money`, `lib`), not by the five folders.
- Tests and stories stay beside their file.
- Inside a feature `pages`, `components`, `hooks` and `utils` may import `@/db`. `stores` and `logic` may not.
- `@powersync/*` and `kysely` are imported only inside `src/db`.
- The work is done by subagents, two phases each, with the main session orchestrating and checking the result.

## Target tree for the code that exists today

```
src/
  main.tsx
  routeTree.gen.ts
  styles.css
  vite-env.d.ts
  routes/
    __root.tsx
    index.tsx                     mounts TransactionsPage
    settings.tsx                  mounts SettingsPage
  app/
    app-shell.tsx
    sections.ts
    database-gate.tsx (+ test)
  features/
    theme/
      index.ts
      components/theme-error.tsx
      hooks/use-theme.ts (+ test)       useTheme, useApplyTheme, useThemeChoice
      utils/apply-theme.ts (+ test)     applyTheme
      utils/save-theme.ts               saveTheme and the last saved theme it falls back to
      stores/theme-error.ts             useThemeError
      logic/theme.ts (+ test)           themes, Theme, isTheme
    pwa/
      index.ts
      components/update-prompt.tsx
      utils/update.ts (+ test)          registerServiceWorker, applyUpdate
      utils/storage.ts (+ test)         requestPersistentStorage
      stores/pwa.ts                     usePwa
      stores/storage.ts                 useStorage
    settings/
      index.ts
      pages/settings-page.tsx
    transactions/
      index.ts
      pages/transactions-page.tsx       today's placeholder
  db/                                   unchanged
  shared/
    ui/        button, kbd, logo (+ stories)
    commands/  commands, shortcut, command-palette (+ tests)
    lib/       cn
```

## Steps

Each phase ends with the tests and lint for the touched files, and one commit. The phases are squashed to about three commits before handing over: the document, the moves, the rules.

### Phase 1: write it down

- [x] 1. Create `docs/architecture.md` with the layers, the feature folders, the import rules and one worked example.
- [x] 2. Link it from `AGENTS.md` and add the short rules an agent needs while coding.

### Phase 2: shared code

No behaviour changes in this phase or the next. Here files only move and imports change. In phase 3 four files are also split, and their tests split with them.

- [x] 3. Move `components/button`, `kbd` and `logo` with their stories to `shared/ui/`. Fix the stories' relative import of `.storybook/preview`.
- [x] 4. Move `lib/cn.ts` to `shared/lib/`.
- [x] 5. Move `commands/*` to `shared/commands/`.
- [x] 6. Update every import of the moved files.

### Phase 3: app and features

- [x] 7. Move `app-shell`, `sections` and `database-gate` with its test to `app/`.
- [x] 8. Build `features/theme`. Split `theme.ts` into `logic/theme.ts` and `utils/apply-theme.ts`. Split `use-theme.ts` into the hooks, `utils/save-theme.ts` and `stores/theme-error.ts`. Add `index.ts`.
- [x] 9. Build `features/pwa`. Split `update.ts` and `storage.ts`: each store goes to `stores/`, each function to `utils/`. `update-prompt.tsx` goes to `components/`. Add `index.ts`. Update the comment in `vite.config.ts` that names the old path.
- [x] 10. Build `features/settings`: the body of `routes/settings.tsx` becomes `pages/settings-page.tsx`, with its small helper components kept in the same file. The route file keeps only the route.
- [x] 11. Build `features/transactions` with the placeholder page.
- [x] 12. Change `main.tsx`, `routes` and `app` to import features only through `index.ts`.
- [x] 13. Search `docs/`, `AGENTS.md`, `README.md` and code comments for old paths and update them.

### Phase 4: rules

Steps 14 to 19 are dependency-cruiser rules. Each gets a comment that tells an agent how to fix the violation, like the existing cycle rule.

- [ ] 14. Layers: `shared` imports nothing above it, `db` imports only `shared`, `features` import no `app`, `routes` or `main.tsx`.
- [ ] 15. Feature borders: a file outside `features/<name>` imports only `features/<name>/index.ts`.
- [ ] 16. Order inside a feature: `pages → components → hooks → utils → stores → logic`.
- [ ] 17. Purity: `logic` imports no `react`, `react-dom`, `zustand` or `@/db`. `stores` imports no `@/db`. Test files are exempt.
- [ ] 18. PowerSync and Kysely only in `src/db`.
- [ ] 19. Add an ESLint rule for `features/*/logic/` that forbids the browser globals `window`, `document`, `navigator`, `localStorage` and `sessionStorage`, with its reason beside it. Test files are exempt. The user agreed to this lint config change on 2026-12-19.
- [ ] 20. Prove each rule works: add one breaking import or global, see the check fail with the right message, remove it.

### Phase 5: finish

- [ ] 21. Run `pnpm check`.
- [ ] 22. Run `pnpm build && pnpm e2e`, because every path changed and the service worker is rebuilt.
- [ ] 23. Squash to about three commits.

## Done when

- [ ] `src` matches the target tree and the old `components`, `commands`, `lib`, `pwa` and `theme` folders are gone.
- [ ] `pnpm check` and `pnpm build && pnpm e2e` pass.
- [ ] Every rule in phase 4 was seen to fail on a breaking import or global.
- [ ] `docs/architecture.md` exists and `AGENTS.md` links to it.
- [ ] The app behaves as before: no test was changed except for its imports and for moving with the code it covers in the four splits.
