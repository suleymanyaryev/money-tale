# Architecture

The code is grouped by feature. Every file has one obvious home, and `pnpm check` fails when an import breaks the rules below.

## Layers

From top to bottom:

1. `src/main.tsx` and the other files directly in `src`
2. `src/routes` and `src/app`
3. `src/features`
4. `src/db`
5. `src/shared`

A file imports only from its own layer or a lower one. `shared` imports nothing above it. `db` imports only `shared`. `features` import no `app`, `routes` or `main.tsx`.

- `src/routes` holds thin files. A route mounts a page from a feature, checks the page's search params when it has any, and does nothing else.
- `src/app` holds the app shell, the section list, the dialog of all keyboard shortcuts and the database gate: the code that wraps every page.
- `src/db` holds the schema, migrations and all SQL, one file per entity.
- `src/shared` holds code that knows nothing about any feature.

## One page load, one profile

`src/main.tsx` asks which profile the tab has open. With one, it loads `src/open-app.tsx`, the router and every page behind it. With none, it mounts `ProfilesPage`. The database is created when `src/db/database.ts` loads, from the file of the open profile, so nothing that `main.tsx` imports statically may reach that file, also not through a feature's `index.ts`. The profile choice reads a profile's files through `src/db/profile-files.ts`, which does not import it. For the same reason **Exit** does not import the database: `database.ts` says in `shared/profile` how to wait for its writes, and Exit waits for them before it leaves the page. In the desktop app the `backup` feature says there too what to write on the way out, which is the automatic backup: `backup` imports `profiles`, so Exit cannot import it.

While a scanned receipt waits, is read or is open as a proposal, the browser asks before the page is left. A page that an exit or a restore in another tab sends away drops the whole queue of scans first, or the user could stay on data that is gone. Neither may import `transactions`, so that feature says in `shared/profile` how to drop it.

In the desktop app, WebKit can keep a page that was left, for Back, with its database worker, which holds the files, and the page that follows then never opens the database. So `database.ts` has the worker of such a page ended as it is put away, and the page reloads if it is brought back.

A tab with a profile open holds a Web Lock of that profile until its page is gone, and `main.tsx` takes it before it loads the app. Deleting a profile removes its files only once it holds that lock alone. A removal that succeeds would not say that every tab has left: an idle tab holds no file, and in WebKit its next write makes a removed file again.

## Features

A feature is one folder in `src/features`. Today there are thirteen, and they are small. Each later milestone adds its own.

| Feature | Holds |
|---|---|
| `profiles` | The screens before a profile is open (the profile choice and the new profile screen), opening a profile, **Exit** with its message to the other tabs, the open profile's name and its group of Settings, the list of profiles that the browser keeps outside every database, and its rules |
| `theme` | Light and dark theme: the choice, applying it and saving it, its commands, and the Theme group of Settings |
| `pwa` | The service worker, the update prompt, persistent storage, the commands that ask for it again and that update the app, and the "Your data" and "App" groups of Settings |
| `settings` | The settings page, which mounts the groups that `currencies`, `theme`, `backup`, `pwa`, `scanning` and `profiles` build, and itself only the row of the keyboard shortcuts. It gives the group of `pwa` the date the data was first stored: `main.tsx` imports `pwa`, so `pwa` may not read the database |
| `backup` | The backup file, "Back up now" and "Restore a backup": the Backup group of Settings, the restore dialog with the password of a protected backup, checking a chosen file, the two commands, the offer of a backup, the reminder line with its days, "Restore a backup" for the first start screen, and the automatic backup of the desktop app, into a folder of each profile, which the root route mounts above that screen, with the message of its failure, which the app shell mounts |
| `transactions` | The Transactions page: day cards with the list by keyboard, the search line and the advanced search over the same filters (in the URL), with the matches in place of the month and their CSV file, the selection of many with its sum and the form that changes them all, the add pane (date, grid of what was just entered with quantities and prices, quick line, what it reads and the last price hint), receipts (the slip with the header, total check and discount), scanning: the queue of the chosen receipts with at most three running, the proposal of the one that is read in place of the add pane, with its rows matched to earlier printed texts, their marks and its warnings, accepting and discarding it, and the photo with the rail of the queue in place of the list, transfers as one row with their fee and the offer of their rate, the details pane, and the transaction commands |
| `wallets` | The Wallets page: list, total, the totals of the debts, form, counting, moving, archiving and deleting, and the wallet commands |
| `debts` | The Debts page: the totals, the people with a balance, the chosen person in the pane with the balances, settling, forgiving and the history, and the debt commands |
| `categories` | The Categories page: the tree with its Expense and Income tabs, the chosen category in the pane, and the read-only Built in group |
| `items` | The Items page: the list of items with the chosen one in the pane (name, parent and its products, which are renamed, moved, merged and deleted there), Merge and Delete, and the item commands |
| `lists` | The Lists page: the People, Events, Tags, Shops and Units tabs, the chosen one in the pane (name, an event's dates and timeline, a person's debts, latest transactions), Merge and Delete, and the list commands |
| `scanning` | The reader: it sends the photos of one receipt, with the names of items, products, categories and shops, to the scanning endpoint through the `fetch` it is handed, and gives back a checked reading or the sentence of its failure. It also tests the connection, which gives the list of models, and whether a model reads images, and its group of Settings sets the endpoint up with them, in one dialog of four steps. Every request goes through the `fetch` of `utils/scanning-fetch.ts`, which `scanReceipt`, the one function that `transactions` calls, hides. Each API style is one file in `logic`. It knows nothing of the grid, rows or receipts |
| `currencies` | The first start question, which mounts the restore of the `backup` feature, the main currency in Settings, the rate cards in Settings, and the commands of the rates |

Every feature uses the same folders. A folder exists only when it has a file.

| Folder | Holds |
|---|---|
| `pages` | One component per route, or per screen that `main.tsx` mounts. Pages put components together |
| `components` | The feature's own React components |
| `hooks` | React hooks |
| `utils` | Helpers with side effects: saving through `@/db`, browser APIs, changing a store |
| `stores` | Small Zustand stores for interface state, never database rows |
| `logic` | The feature's rules as pure functions |

Two files sit at the feature root:

- `index.ts` is the public face of the feature. It exports only what other code needs.
- `commands.ts` holds every command of the feature, when it has any, in a hook named `use<Folder>Commands`, such as `useWalletsCommands`, which the app shell mounts. A hook for a screen that stands outside the shell says which it is for: `useProfileChoiceCommands` is named for its screen, and `useExitKey` for the one key that a screen in place of the shell keeps. A command that presses a button of one part of a page is listed there with `onlyListed`, and the button registers it with `useButtonCommand`.

Every feature with a part on Settings exports it as a component from its `index.ts`. The settings page mounts these and reads no feature's store.

### Rules inside a feature

- Imports go one way: `pages` → `components` → `hooks` → `utils` → `stores` → `logic`. A file may import from its own folder or from folders to the right of it.
- `logic` is pure: no React, no `@/db`, no stores, no browser APIs. It imports only `shared` and other files in its own `logic` folder.
- `stores` may not import `@/db`. A store file contains only the store. A change to it that is written in more than one place is one named function in `utils`.
- `pages`, `components`, `hooks` and `utils` may import `@/db`.
- Why the chosen row of a list with a pane cannot be deleted is one pure function, `whyNotDelete`, in `logic`. The Delete button, the reason under it and the command all read it.
- There is no global store and there are no slices.
- Imports inside a feature are relative. Imports across a border use `@/`.
- A file inside a feature never imports its own feature's `index.ts`. It imports the file it needs directly.
- Tests and stories stay beside their file.

## Importing a feature

Code outside `features/<name>` imports only `features/<name>/index.ts`:

```ts
import { ThemeSettings } from '@/features/theme'
```

Features may import each other this way. There are no cycles.

## Where SQL lives

All SQL stays in `src/db`, one file per entity (`db/wallets.ts`, `db/settings.ts`). Features call the functions and queries it exports. `@powersync/*` and `kysely` are imported only inside `src/db`.

Transactions have three files. `transaction-queries.ts` holds the queries of the screens and the columns that other queries of transactions share. `transaction-rows.ts` reads and writes the rows and their links, with what a row needs for that: its wallet, its category and the rate of its date. `transactions.ts` holds the rules of adding, changing, deleting and restoring. `transaction-rows.ts` imports neither of the other two, so a file that only writes rows, such as `wallets.ts` for a count, takes no rules with them.

Receipts have four files. `receipts.ts` imports `transactions.ts` to write lines, and deleting or restoring a transaction also changes its receipt, so what both need is in `receipt-rows.ts`; in one file the two would import each other. `proposals.ts` saves a scanned receipt with all its lines in one write, and reads what a scan needs: the lists it is sent and matched to, the printed texts of a shop and a saved receipt that is the same. `header-uses.ts` tells the lists and wallets whether a receipt header names one of theirs, and moves it there when two are merged.

`find.ts` finds the transactions of a search by its filters, and reads the rows of their CSV file. `many-transactions.ts` changes or deletes many transactions in one write, a transfer always whole, with the functions of `transactions.ts`, `transaction-rows.ts` and `transfers.ts`, and undoes both. Delete on the screens, and its undo, go only through it, also for one transaction. Undoing an add does not: `undoAdd` and `undoAddToReceipt` refuse a row that changed since.

`backup.ts` reads and replaces every table that a backup holds, which it takes from the schema, keeps the device settings of backups, the automatic backup and the reminder, and watches those tables for changes since them. The database gate starts the watching. `setting-keys.ts` names the device settings that a restore forgets and a feature writes. `scanning-endpoint.ts` keeps the scanning endpoint as one device setting, with its key, so no backup holds it.

A transfer has no table: `transfers.ts` writes its two halves and its fee as rows of `transactions`, always together. `transactions.ts` refuses to change or delete one of them alone.

`new-names.ts` makes the names that a typed line or field has and its list does not, inside the write of whatever uses them, so `transactions.ts`, `transfers.ts`, `receipts.ts` and `many-transactions.ts` call it.

The SQL that moves a product to another item is in `items.ts`, not in `products.ts`: merging two items moves their products too, and `products.ts` already imports `items.ts`.

## What `shared` is

`shared` is grouped by topic, not by the seven feature folders:

- `shared/ui`: buttons, text fields, date fields with their calendar, selects and comboboxes (ours at the desktop width, the browser's below it), whether the window has that width (`use-desktop.ts`), the open state and the keys of a popup in a pane (`use-popup.ts`), key labels, the scroll area that every scrolling container uses (but not the text field of the quick line, nor the box around the add pane, which scrolls only on a phone), the logo, the groups and rows of Settings, opening and closing folded parts, the reason of a refused value (`field-error.tsx`), `Dialog` (`dialog.tsx`), which gives every dialog one look, holds the app's shortcuts, keeps Tab inside and gives the focus back, with `wide` for one of steps or fields side by side, which fills a phone's screen, the input of `TextField` on its own (`text-input.tsx`), for a place with no label above it, other primitives with their stories
- `shared/commands`: the command registry, shortcuts, the prefix and whether the app is armed, the pill that shows the key of a button, and the command palette
- `shared/panes`: the numbered pane a page wraps its parts in, which one is active, the pane keys, where each pane takes the keyboard back, keeping Tab inside a pane or the profile choice, the starts and the Enter key of a page with a list and a form, `ListRow` (`list-row.tsx`), the button of a row in such a list with its focus and chosen look, `BackToList` (`back-to-list.tsx`), the phone's way from pane 2 back to the list, and "Merge into" (`merge-into.tsx` and `merge-request.ts`), which asks for the row that the chosen one is merged into
- `shared/profile`: the profile that the tab has open, which `db`, the `profiles` and `backup` features and `main.tsx` read, what Exit waits for before it leaves the page: the database's writes, which `db` gives, and what a feature still has to write, and how to drop the work that the browser would ask about (`unsaved-work.ts`)
- `shared/password`: how a password is stretched into the key of a database and how a wrong one is told, which the `profiles` feature uses, and the file of a protected backup, which the `backup` feature writes and reads with the same key
- `shared/names`: a name that was typed and that its list does not have yet, a name written as one word with `_`, a noun with its article, the order of names outside SQL (`compare-names.ts`), and `Named`, the type of a row with an id and a name
- `shared/money`: the currency list and pure money maths: reading, formatting and converting amounts, an amount with its currency code as one text (`amount-text.ts`: signed, unsigned, or with only its minus), and the rate of a date from the rate list (`list-rate.ts`). `db` reads that rate with a lookup of its own, inside its writes
- `shared/quantity`: the six measures and how they convert, and pure maths on whole thousandths: reading and writing quantities and sizes, the price per unit and the amount from it
- `shared/receipt-reading`: what a scan reads on a receipt (`reading.ts`), the scanning endpoint with what a change of it clears and when it is ready (`scanning-endpoint.ts`), and reading a printed amount and a printed quantity, which are looser than typed ones (`printed-numbers.ts`)
- `shared/category`: the icon set, the colour names, the component that draws a category icon on its colour, and the ids and names of the categories that the app itself makes (`built-in-categories.ts`)
- `shared/date`: today's calendar date on the device, how a date and a time are read, and every format they are written in, one function for each (`calendar-date.ts`), a hook that moves it on at midnight (`use-today.ts`), and what a period of months is (`period.ts`)
- `shared/undo`: the one message with an Undo button or another action, its store, and `attempt` and `undo`, which show an `IntegrityError` in that message
- `shared/suggestions`: the popover of names under or above a text field, which name matches best, its keys, and a text field that only takes one of them
- `shared/backup`: what a backup holds, which `db` reads and writes and the `backup` feature puts in a file and checks
- `shared/download`: saving a text as a file (`save-file.ts`): through the browser's download, or in the desktop app through the system's save window. The safety copy of the desktop app does not use it: `write-to-downloads.ts` in `shared/desktop` writes that
- `shared/desktop`: whether this build is the desktop app (`is-desktop-app.ts`), which is Vite's mode `desktop`, the functions that ask Tauri for what a browser cannot do, among them the `fetch` that goes out through the app's core (`fetch-through-core.ts`), and `end-workers-of-kept-pages.ts`, which `db` calls. `@tauri-apps/*` is imported only here
- `shared/errors`: `IntegrityError` and `NameTakenError`, which `db` throws, and `refusalOf`, for an edit in place
- `shared/form`: the glue between a pure check function and react-hook-form, `saveForm`, and the form that tries a typed password
- `shared/lib`: small helpers: `cn`, and a count with its digit groups (`count-text.ts`)

Put code in `shared` when two or more features need it and it knows nothing about either of them. Code that one feature uses stays in that feature.

Outside SQL, dates, counts and the order of names are written only in `shared`, also a date format that has one user, and lint checks it. Queries that sort by name use `COLLATE NOCASE`.

A dialog is made from `Dialog`. The command palette is the exception and uses Base UI's dialog itself. A row of a list with a pane is a `ListRow` and the phone's Back button of a pane 2 is a `BackToList`, except on Transactions, which has rows and a Back button of its own. A text input with no label above it is a `TextInput`, unless it has a look of its own, as a cell or a chip field does.

## Worked example: the `wallets` feature

Milestone 2 added wallets, and milestone 9 the count and the totals of the debts. The files are:

```
src/
  db/
    wallets.ts                  SQL: walletsQuery, walletUsesQuery, saveWallet, moveWallet, countWallet, archiveWallet, deleteWallet
  shared/
    money/
      currencies.ts             the seven currencies
      money.ts                  pure maths on whole minor units: parse, format, convert
      money.test.ts
      list-rate.ts              the rate valid on a date from the rate list
      list-rate.test.ts
      sum-amount.ts             reads a typed sum, such as 300+80+20
      amount-text.ts            an amount with its sign and its currency, for reading
  features/
    wallets/
      index.ts                  exports WalletsPage, useWalletsCommands, and the totals and MissingRates for other pages
      commands.ts               new wallet, count, move, archive, delete: the wallet commands
      pages/
        wallets-page.tsx        the list in pane 1 and the form in pane 2, mounted by routes/wallets.tsx
      components/
        no-wallets.tsx          the empty state
        missing-rates.tsx       the message about currencies left out of the total
        debt-totals-link.tsx    what is owed to you and by you, linking to the Debts page
        debt-totals-link.stories.tsx
        archived-wallets.tsx    the folded list of archived wallets
        wallet-list.tsx         the list, its arrow keys, and Enter into the form
        wallet-row.tsx          one wallet in the list
        amount.tsx              an amount in its currency
        wallet-pane.tsx         the archived view, or the form
        wallet-count.tsx        the Count button, or the count form while it is open
        count-form.tsx          the form of the counted amount, with the live difference
        wallet-form.tsx         the form of one wallet, with its state
        wallet-action-bar.tsx   move, archive and delete
        wallet-pane.stories.tsx  several visual states, so it has stories
      hooks/
        use-wallet-uses.ts      what uses the chosen wallet, for its Delete and the command
      utils/
        wallet-actions.ts       count, move, archive, bring back and delete, reporting in the Undo message
        choose-wallet.ts        chooses the wallet of the pane, the empty form, or none
        focus-wallet.ts         puts the keyboard on a wallet's row
        request-count.ts        asks for the count form
      stores/
        chosen-wallet.ts        which wallet is chosen
        count-request.ts        raised each time Count is asked for
      logic/
        wallet-form.ts          checks the typed form: a draft or a reason
        read-count.ts           reads the counted amount: it and its difference, or a reason
        debt-totals.ts          the two totals of the debts and the currencies left out
        wallet-total.ts         the total, each wallet's value and the currencies left out
        wallet-moves.ts         whether a wallet can move up or down
        wallet-uses.ts          why a wallet cannot be deleted
```

How the pieces connect:

- `routes/wallets.tsx` imports `WalletsPage` from `@/features/wallets` and mounts it.
- `wallets-page.tsx` wraps its parts in `Panes` and `Pane` from `@/shared/panes`: the list is pane 1 and the form pane 2, which the pane keys move between. Tab stays inside a pane.
- `wallets-page.tsx` reads `walletsQuery` and the rate list through `@/db`, gets the main currency from `@/features/currencies`, and gives them to `wallet-total.ts` with today's date.
- `wallet-actions.ts` in `utils` writes through `@/db/wallets` and shows the Undo message through `@/shared/undo`.
- `wallet-total.ts` and `wallet-form.ts` in `logic` import only from `@/shared/money` and each other. They can be tested with no setup.
- `chosen-wallet.ts` in `stores` holds only the store.
- `features/settings` mounts `MainCurrencySettings` and `RatesSettings` from `@/features/currencies`, never a file inside it.

## Failed writes

A failed write is reported in one of three ways. `src/db` words each refusal as the sentence the user reads, and the helper tells a refusal from a failure with no reason, so `features`, `app` and `routes` test for no error class and reword nothing from `db`. Lint refuses such a test there.

| The write | Helper | What the user reads |
|---|---|---|
| A row action or a settings write | `attempt` in `shared/undo/undo-actions.ts`. Its Undo goes through `undo`, from the same file | In the message at the bottom: the reason, or the caller's failure text |
| A form with a Save button | `saveForm` in `shared/form/save-form.ts` | A taken name under Name, any other reason above Save, and for a failure with no reason the form's sentence with "Try again." |
| An edit in place: a cell, a line, a name made while typing | `refusalOf` in `shared/errors/refusal-of.ts`, which returns the reason | Where it was typed: the reason, or the caller's fallback |

A settings write is wrapped where it is made, so every caller reports alike. Two places keep their own report: the automatic backup, whose message stays until closed, and the first start question, with one fixed sentence.

## Forms

- A form with a Save button uses react-hook-form: it holds the values, the errors, which fields were edited, and the reset. A place that saves while typing, or on a click, does not use it. The change form of a selection, the first start question and the delete-profile dialog keep `useState`.
- A form is a component of its own (`rate-form.tsx`, `wallet-form.tsx`), so its state lives in it. When it is mounted only while it is open, closing it drops what was typed and Cancel needs no reset. There is no form hook: each form calls `useForm` and resets itself after a save.
- The rules stay pure functions in the feature's `logic`, such as `checkWalletForm`. They return a draft or a reason for each field. `checkResolver` in `shared/form` connects such a function to `useForm`, so a rule is never copied into a component.
- A form whose fields follow a stored row gives `useForm` `values` from that row and `resetOptions: { keepDirtyValues: true, keepErrors: true }`. A field the user has not edited follows the stored row, typed text is never replaced, and a refusal stays. A form with nothing to follow while it is open, such as Count or Rename profile, uses `defaultValues`.
- A form that writes to the database saves through `saveForm`, and resets only when it returns true. The parent closes an opened form after a save.
- While it saves, the Save of a form that saves through `saveForm` takes `busy` from `Button`, not `disabled`, which drops the keyboard focus.
- A change to any field clears every refusal: `clearErrors()` with no names, on the form's `onChange` and in the `onChange` of each `Select`, `Combobox` and `DateField`, whose popup sends no change event. A form of one field (rename profile, the password) clears that field.
- A form that was opened has Cancel and Escape, and a form that is the pane has neither. The rate form has Cancel only, and a single field opened in a row (rename profile, the password) has Escape only.
- A refusal that appears after a submit is a `FieldError` from `shared/ui`: small, red, and said at once by a screen reader. `TextField`, `DateField`, `Select` and `Combobox` show one under them from their `error` prop. The message of the whole form is `errors.root` in a `FieldError` above Save. A reason that appears while the user types is a `role="status"` line, which waits its turn. The reason of "Create product" and the box of a refused change keep their own look.
- `Select`, `Combobox` and `DateField` go in a `Controller`, not in `register`: they do not see a value that RHF writes into the input, such as a stored row that changed.
- React Compiler keeps the result of `register('name')` until `register` changes. A `reset` after a save has to pass `keepFieldsRef: true`, or the fields lose their refs. Read `formState` in the component body (`formState: { errors }`), not inside a handler.
- No validation library is added. See `docs/planning/preferred-tech-stack.md`.

## Requests

What a command or a button asks of another part, such as to open or to take the focus, is a request: a counter in a store, raised each time it is asked for, so that asking again is seen. When more than one part could answer, the store holds the target beside the counter.

Count is the example. `stores/count-request.ts` of the `wallets` feature holds the counter, `utils/request-count.ts` raises it and `components/wallet-count.tsx` answers. It keeps the number it was mounted with, so it is open from the first ask after it was mounted until it is closed, and an earlier ask is not for it. "Merge into" does the same, with the row's id as its target. The Settle and Forgive forms of `debts` also keep in their store which one is open, as only one may be and an ask by key has to hold until the wallets load, and there the counter only moves the focus.

These are not requests:

- a boolean that stays up, which is state
- the fields of the receipt switch that wait (`enterWaits`, `rowWaits`, `daysWait`), which are a queue
- an ask that has to be kept until it is answered, also when it comes from another page, such as `allAsked`, `changeAsked` and `toList` of the transactions list

## Checks

`pnpm check` runs dependency-cruiser for the layer, border, order and purity rules, and ESLint for the browser globals that `logic` may not use. Every rule has a comment that says how to fix a violation.
