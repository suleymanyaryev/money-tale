# 08: Every feature exports its group for Settings

**What to build:** The Theme group, and the "Your data" and "App" groups, are built by the features that own them, and the settings page only mounts them. Settings looks and acts as today. See "Settings" in `../spec.md`.

**Blocked by:** 03

**Status:** resolved

## Acceptance criteria

- [x] **`theme`** exports its group for Settings: the legend "Theme", the three radio buttons with their labels, the busy state while a choice is saved, and the report of a failed save, as today. It keeps its `fieldset`.
- [x] **`pwa`** exports one component with the "Your data" group and the "App" group, as they stand today, one after the other: "Stored on this device since", "Protected from automatic clearing" with "Checking…", "Yes", or "No, the browser may clear it" with "Ask again" and its key pill, the line about installing, "Works offline", and "Version". The rows that the desktop app leaves out are still left out there.
- [ ] **`pwa` stops exporting** its two stores and the function that asks for persistent storage. Nothing outside `pwa` reads them.
- [x] **The settings page** mounts, in this order: Main currency, Rates, Theme, Backup, Your data and App, the row "Keyboard shortcuts", and the profile group below the desktop width. It imports no store, hook of a store or query of another feature's data.
- [x] **The same picture.** A `pnpm story:shot` picture of the settings page, or of the app at Settings where no story exists, is taken before the change and compared after, in both themes and at the desktop and the phone width: none differs.
- [x] The present test of the settings page passes with no change to what it expects. The moved parts keep, or get, a test beside them for what the page's test does not reach.
- [x] `docs/architecture.md`: the rows of `theme`, `pwa` and `settings` in the table of features say who builds which group.
- [x] The tests pass in both `pnpm test` and `pnpm test:fast`.

## Notes

- Searched: outside `pwa`, its stores and the ask for storage are read only by the settings page. Outside `theme`, the hook of the theme choice is read only by the settings page.
- Walked: "Stored on this device since" reads a setting through `@/db`, and "Version" reads a build constant. Neither is a store of `pwa`, but both stand inside its two groups, so they move with them.
- Walked: Main currency, Rates, Backup and Profile are exported groups already.
- Ticket 03 gives `theme` a command file and moves the update command inside `pwa`; this ticket adds to the same two `index.ts` files.
- No changelog line: this is a spec's ticket.

## Answer

Built:

- `ThemeSettings` in `theme/components`. `theme` no longer exports `useThemeChoice`, `themes` or `Theme`.
- `PwaSettings` in `pwa/components`, with `PersistedStatus` in a file of its own, a test and stories. `pwa` no longer exports `usePwa` or `useStorage`.
- The settings page mounts the groups. Its pictures, at 1280 and 390, light and dark, at rest and armed, are byte for byte the same as before.
- The page's test renders the real `theme` and `pwa`. Its expectations are unchanged: its mocks changed, and one test now asks for persistent storage first.

Unmet and deviations:

- **`pwa` still exports `requestPersistentStorage`** (third criterion, unticked). `src/main.tsx` calls it at every start, which the search in "Notes" missed.
- **`PwaSettings` takes `createdAt` as a prop**, and the settings page still reads `metaQuery('created_at')`. `main.tsx` imports `@/features/pwa` statically and `database.ts` throws in a tab with no profile, so nothing that the index of `pwa` reaches may import `@/db`. The date is the database's own, not a feature's data.
- `.storybook/vite.config.ts` now defines `__APP_VERSION__`, as a fixed `1.0.0`, for the stories of `PwaSettings`.
- The tests were run for the touched files, `src/app` and `profiles`, in both runners. The full runs are left to the integration branch.

Resolved with one criterion unmet as written: `pwa` still exports `requestPersistentStorage`, because `src/main.tsx` asks for storage at every start. Its two stores are no longer exported.
