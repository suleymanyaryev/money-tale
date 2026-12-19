# Architecture

The code is grouped by feature. Every file has one obvious home, and `pnpm check` fails when an import breaks the rules below.

## Layers

From top to bottom:

1. `src/main.tsx`
2. `src/routes` and `src/app`
3. `src/features`
4. `src/db`
5. `src/shared`

A file imports only from its own layer or a lower one. `shared` imports nothing above it. `db` imports only `shared`. `features` import no `app`, `routes` or `main.tsx`.

- `src/routes` holds thin files. A route mounts a page from a feature and nothing else.
- `src/app` holds the app shell, the section list and the database gate: the code that wraps every page.
- `src/db` holds the schema, migrations and all SQL, one file per entity.
- `src/shared` holds code that knows nothing about any feature.

## Features

A feature is one folder in `src/features`. Today there are four, and they are small. Each later milestone adds its own, such as `wallets` or `categories`.

| Feature | Holds |
|---|---|
| `theme` | Light and dark theme: the choice, applying it, the error when it cannot be saved |
| `pwa` | The service worker, the update prompt, persistent storage |
| `settings` | The settings page |
| `transactions` | The transactions page (a placeholder for now) |

Every feature uses the same folders. A folder exists only when it has a file.

| Folder | Holds |
|---|---|
| `pages` | One component per route. Pages put components together |
| `components` | The feature's own React components |
| `hooks` | React hooks |
| `utils` | Helpers with side effects: saving through `@/db`, browser APIs, changing a store |
| `stores` | Small Zustand stores for interface state, never database rows |
| `logic` | The feature's rules as pure functions |

Two files sit at the feature root:

- `index.ts` is the public face of the feature. It exports only what other code needs.
- `commands.ts` registers the feature's keyboard commands, when it has any.

### Rules inside a feature

- Imports go one way: `pages` → `components` → `hooks` → `utils` → `stores` → `logic`. A file may import from its own folder or from folders to the right of it.
- `logic` is pure: no React, no `@/db`, no stores, no browser APIs. It imports only `shared` and other files in its own `logic` folder.
- `stores` may not import `@/db`. A store file contains only the store. The functions that change it live in `utils`.
- `pages`, `components`, `hooks` and `utils` may import `@/db`.
- There is no global store and there are no slices.
- Imports inside a feature are relative. Imports across a border use `@/`.
- A file inside a feature never imports its own feature's `index.ts`. It imports the file it needs directly.
- Tests and stories stay beside their file.

## Importing a feature

Code outside `features/<name>` imports only `features/<name>/index.ts`:

```ts
import { useThemeChoice } from '@/features/theme'
```

Features may import each other this way. There are no cycles.

## Where SQL lives

All SQL stays in `src/db`, one file per entity (`db/wallets.ts`, `db/settings.ts`). Features call the functions and queries it exports. `@powersync/*` and `kysely` are imported only inside `src/db`.

## What `shared` is

`shared` is grouped by topic, not by the six feature folders:

- `shared/ui`: buttons, key labels, the logo, other primitives with their stories
- `shared/commands`: the command registry, shortcuts and the command palette
- `shared/money`: pure money maths (added in milestone 2)
- `shared/lib`: small helpers such as `cn`

Put code in `shared` when two or more features need it and it knows nothing about either of them. Code that one feature uses stays in that feature.

## Worked example: a `wallets` feature

Milestone 2 adds wallets. The files would be:

```
src/
  db/
    wallets.ts                  SQL: wallet queries, saveWallet, archiveWallet
  shared/
    money/
      money.ts                  pure maths on whole minor units: add, split, format
      money.test.ts
  features/
    wallets/
      index.ts                  exports WalletsPage, useWallets, walletCommands
      commands.ts               "New wallet" command
      pages/
        wallets-page.tsx        lists wallets, mounted by routes/wallets.tsx
      components/
        wallet-card.tsx
        wallet-form.tsx
        wallet-form.stories.tsx  several visual states, so it has stories
      hooks/
        use-wallets.ts          reads wallets with useLiveQuery(walletsQuery)
        use-wallet-form.ts
      utils/
        create-wallet.ts        validates with logic, then calls saveWallet from @/db
        save-wallet-draft.ts    keeps the draft in the store
      stores/
        wallet-form.ts          useWalletFormStore: the open dialog and the draft
      logic/
        wallet.ts               rules: valid name, one currency, balance from entries
        wallet.test.ts
```

How the pieces connect:

- `routes/wallets.tsx` imports `WalletsPage` from `@/features/wallets` and mounts it.
- `wallets-page.tsx` uses `wallet-card.tsx` and `use-wallets.ts`.
- `use-wallets.ts` reads through `@/db/wallets`. `create-wallet.ts` writes through it.
- `wallet.ts` in `logic` imports from `@/shared/money` and nothing else. It can be tested with no setup.
- `wallet-form.ts` in `stores` holds only the store. `save-wallet-draft.ts` in `utils` changes it.
- A later `transactions` feature that needs wallets imports `@/features/wallets`, never a file inside it.

## Checks

`pnpm check` runs dependency-cruiser for the layer, border, order and purity rules, and ESLint for the browser globals that `logic` may not use. Every rule has a comment that says how to fix a violation.
