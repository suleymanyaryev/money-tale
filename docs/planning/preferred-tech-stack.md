Runtime & language
- node24
- typescript
- pnpm (package manager)

Build & tooling
- vite
- @tanstack/router-plugin (vite plugin, file-based routing + code splitting)
- vite-plugin-pwa (Workbox: service worker, manifest, update prompt)
- eslint + typescript-eslint (or biome)
- prettier (only if using eslint)

UI
- react
- @base-ui/react (for ui elements, styled with tailwindcss)
- react-day-picker (the calendar of a date field, which Base UI does not have)
- tailwindcss
- clsx, tailwind-merge, class-variance-authority (class/variant helpers)
- lucide-react (icons)

Routing & state
- @tanstack/react-router
- zustand (for global state, used only when necessary, other times localState is okay; no DB data in it)

Forms & validation
- react-hook-form (in use: the wallet and rate forms)
- zod, @hookform/resolvers (not added yet: they wait for data from outside the app, such as an import or a sync. The rules of our own forms stay plain functions)

Data (local-first)
- SQLite compiled to WASM (via @powersync/web, local-only mode for now)
- drizzle-orm or kysely (typed queries, both have PowerSync integrations)
- uuidv7 (client-generated IDs)
- PowerSync (as sync engine, later not now)

Testing
- vitest
- @testing-library/react
- jsdom or happy-dom
- playwright (e2e, offline mode simulation)