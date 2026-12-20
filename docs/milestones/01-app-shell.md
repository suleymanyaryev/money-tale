# 1. App shell, offline and database

**Goal:** the app installs, opens offline and stores data safely on the device.

## Scope

- Project setup: Node 24, pnpm, Vite, React, TypeScript, Tailwind, ESLint, Prettier, Vitest with happy-dom, Playwright
- Brand tokens, Onest font bundled with the app, light and dark themes
- Layout: sidebar, list pane and working pane on desktop; bottom tabs on phone
- File-based routes. Planned sections stay out of the menus until they exist
- SQLite through PowerSync in local-only mode, with Kysely for typed queries
- Versioned database updates that run on start
- Service worker, app manifest, icons and an "update available" prompt
- Command palette (`Cmd+K`) and one shared system for shortcuts
- Deployment to free static hosting

## Not included

- Any money features
- Sync or login

## Done when

- [x] The app installs from the browser and opens with the network off
- [x] A test record survives a reload, a browser restart and an app update
- [x] A new release shows the update prompt and never reloads while something is being typed
- [x] The palette opens, filters and runs commands by keyboard
- [x] The app asks the browser for persistent storage and shows whether it was granted

## Findings

- **PowerSync local-only mode:** local data can be moved into sync later. Each local table needs a separate synced table, and the rows are copied across in one transaction. Changing a local table into a synced one, or renaming or removing it, deletes its data. `src/db/schema.ts` is built around this. ([PowerSync docs](https://docs.powersync.com/client-sdks/advanced/local-only-usage))
- **Integrity checks:** `src/db/integrity.ts` replaces foreign keys and unique values.
- **Two tabs open at once:** both show the same data, and changes appear in the other tab.
- **TypeScript 6, not 7:** typescript-eslint does not support 7 yet.
- **Safari private windows:** the database cannot open there. The app explains this instead of showing an empty page. Normal windows work.
- **Still open:** deployment to static hosting. It is finished in milestone 11.
