# 08: Every feature exports its group for Settings

**What to build:** The Theme group, and the "Your data" and "App" groups, are built by the features that own them, and the settings page only mounts them. Settings looks and acts as today. See "Settings" in `../spec.md`.

**Blocked by:** 03

**Status:** ready-for-agent

## Acceptance criteria

- [ ] **`theme`** exports its group for Settings: the legend "Theme", the three radio buttons with their labels, the busy state while a choice is saved, and the report of a failed save, as today. It keeps its `fieldset`.
- [ ] **`pwa`** exports one component with the "Your data" group and the "App" group, as they stand today, one after the other: "Stored on this device since", "Protected from automatic clearing" with "Checking…", "Yes", or "No, the browser may clear it" with "Ask again" and its key pill, the line about installing, "Works offline", and "Version". The rows that the desktop app leaves out are still left out there.
- [ ] **`pwa` stops exporting** its two stores and the function that asks for persistent storage. Nothing outside `pwa` reads them.
- [ ] **The settings page** mounts, in this order: Main currency, Rates, Theme, Backup, Your data and App, the row "Keyboard shortcuts", and the profile group below the desktop width. It imports no store, hook of a store or query of another feature's data.
- [ ] **The same picture.** A `pnpm story:shot` picture of the settings page, or of the app at Settings where no story exists, is taken before the change and compared after, in both themes and at the desktop and the phone width: none differs.
- [ ] The present test of the settings page passes with no change to what it expects. The moved parts keep, or get, a test beside them for what the page's test does not reach.
- [ ] `docs/architecture.md`: the rows of `theme`, `pwa` and `settings` in the table of features say who builds which group.
- [ ] The tests pass in both `pnpm test` and `pnpm test:fast`.

## Notes

- Searched: outside `pwa`, its stores and the ask for storage are read only by the settings page. Outside `theme`, the hook of the theme choice is read only by the settings page.
- Walked: "Stored on this device since" reads a setting through `@/db`, and "Version" reads a build constant. Neither is a store of `pwa`, but both stand inside its two groups, so they move with them.
- Walked: Main currency, Rates, Backup and Profile are exported groups already.
- Ticket 03 gives `theme` a command file and moves the update command inside `pwa`; this ticket adds to the same two `index.ts` files.
- No changelog line: this is a spec's ticket.
