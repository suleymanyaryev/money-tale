# 1. App shell, offline and database

**Goal:** the app installs, opens offline and stores data safely on the device.

## Scope

- Project setup: Node 24, pnpm, Vite, React, TypeScript, Tailwind, ESLint, Prettier, Vitest with happy-dom, Playwright
- Brand tokens, Onest font bundled with the app, light and dark themes
- Layout: sidebar, list pane and working pane on desktop; bottom tabs on phone
- File-based routes, with empty pages for planned sections hidden until they exist
- SQLite through PowerSync in local-only mode, with Kysely for typed queries
- Versioned database updates that run on start
- Service worker, app manifest, icons and an "update available" prompt
- Command palette (`Cmd+K`) and one shared system for shortcuts
- Deployment to free static hosting

## Not included

- Any money features
- Sync or login

## Done when

- [ ] The app installs from the browser and opens with the network off
- [ ] A test record survives a reload, a browser restart and an app update
- [ ] A new release shows the update prompt and never reloads while something is being typed
- [ ] The palette opens, filters and runs commands by keyboard
- [ ] The app asks the browser for persistent storage and shows whether it was granted

## Check early

- **PowerSync local-only mode:** confirm how existing local tables become synced ones later, before any real data is stored.
- **Integrity checks:** PowerSync does not enforce foreign keys or unique values, so add one shared place in the code for these checks.
- **Two tabs open at once:** confirm both see the same data.
