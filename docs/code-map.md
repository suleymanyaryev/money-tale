# Code map

What each feature, file of `src/db` and topic of `src/shared` holds. Look up the part you change and update its line with it. The rules are in `architecture.md`.

## Features

| Feature | Holds |
|---|---|
| `profiles` | The screens before a profile is open (the profile choice and the new profile screen), opening a profile, **Exit** with its message to the other tabs, the open profile's name and its group of Settings, the list of profiles that the browser keeps outside every database, and its rules |
| `theme` | Light and dark theme: the choice, applying it and saving it, its commands, and the Theme group of Settings |
| `pwa` | The service worker, the update prompt, persistent storage, the commands that ask for it again and that update the app, and the "Your data" and "App" groups of Settings |
| `settings` | The settings page, which mounts the groups that `currencies`, `theme`, `backup`, `pwa` and `profiles` build, and itself only the row of the keyboard shortcuts. It gives the group of `pwa` the date the data was first stored: `main.tsx` imports `pwa`, so `pwa` may not read the database |
| `backup` | The backup file, "Back up now" and "Restore a backup": the Backup group of Settings, the restore dialog with the password of a protected backup, checking a chosen file, the two commands, the offer of a backup, the reminder line with its days, "Restore a backup" for the first start screen, and the automatic backup of the desktop app, into a folder of each profile, which the root route mounts above that screen, with the message of its failure, which the app shell mounts |
| `transactions` | The Transactions page: day cards with the list by keyboard, the search line and the advanced search over the same filters (in the URL), with the matches in place of the month and their CSV file, the selection of many with its sum and the form that changes them all, the add pane (date, grid of what was just entered with quantities and prices, quick line, what it reads and the last price hint), receipts (the slip with the header, total check and discount), transfers as one row with their fee and the offer of their rate, the details pane, the transaction commands, and for other pages the filter line over an address of their own (`FilterLine` with `useFilterLine`) and the way to one transaction (`goToTransaction`) |
| `wallets` | The Wallets page: list, total, the totals of the debts, form, counting, moving, archiving and deleting, and the wallet commands |
| `debts` | The Debts page: the totals, the people with a balance, the chosen person in the pane with the balances, settling, forgiving and the history, and the debt commands |
| `reports` | The Reports page: the month, the year or all time in its address, with the steps to the previous and the next one, and the card with its income, expense, difference and corrections, each number but the corrections beside its **Usual**, under the verdict that says the same in sentences, on the current month the card with the forecast and its line chart, the card with what all wallets hold at the ends of the months, and "What changed": the expense and the income categories with their amount, usual and change, where a parent opens to its children. The chosen category, also in the address, has the second pane: its 12 months as bars, its items, its shops and its transactions. The filter line of `transactions` stands in its header: its filters are in the address too (`utils/read-search.ts`), narrow every read of the rows (`hooks/use-report-filters.ts`), and an item or a shop of the pane adds one. Recharts is imported only by files that `hooks/use-loaded.ts` loads (`forecast-chart.tsx`, `wallets-chart.tsx`, `month-bars-chart.tsx`), so its code comes with the page and not with the app |
| `categories` | The Categories page: the tree with its Expense and Income tabs, the chosen category in the pane, and the read-only Built in group |
| `items` | The Items page: the list of items with the chosen one in the pane (name, parent and its products, which are renamed, moved, merged and deleted there), Merge and Delete, and the item commands |
| `lists` | The Lists page: the People, Events, Tags, Shops and Units tabs, the chosen one in the pane (name, an event's dates and timeline, a person's debts, latest transactions), Merge and Delete, and the list commands |
| `currencies` | The first start question, which mounts the restore of the `backup` feature, the main currency in Settings, the rate cards in Settings, and the commands of the rates |

## `src/db`

Transactions have three files. `transaction-queries.ts` holds the queries of the screens and the columns that other queries of transactions share. `transaction-rows.ts` reads and writes the rows and their links, with what a row needs for that: its wallet, its category and the rate of its date. `transactions.ts` holds the rules of adding, changing, deleting and restoring. `transaction-rows.ts` imports neither of the other two, so a file that only writes rows, such as `wallets.ts` for a count, takes no rules with them.

Receipts have three files. `receipts.ts` imports `transactions.ts` to write lines, and deleting or restoring a transaction also changes its receipt, so what both need is in `receipt-rows.ts`; in one file the two would import each other. `header-uses.ts` tells the lists and wallets whether a receipt header names one of theirs, and moves it there when two are merged.

`find.ts` finds the transactions of a search by its filters, and reads the rows of their CSV file. `many-transactions.ts` changes or deletes many transactions in one write, a transfer always whole, with the functions of `transactions.ts`, `transaction-rows.ts` and `transfers.ts`, and undoes both. Delete on the screens, and its undo, go only through it, also for one transaction. Undoing an add does not: `undoAdd` and `undoAddToReceipt` refuse a row that changed since.

`reports.ts` belongs to no entity: it holds the reads that a report is worked out from, of transactions with the names they show and of wallet balances, and the `reports` feature does the sums.

`backup.ts` reads and replaces every table that a backup holds, which it takes from the schema, keeps the device settings of backups, the automatic backup and the reminder, and watches those tables for changes since them. The database gate starts the watching. `setting-keys.ts` names the device settings that a restore forgets and a feature writes.

A transfer has no table: `transfers.ts` writes its two halves and its fee as rows of `transactions`, always together. `transactions.ts` refuses to change or delete one of them alone.

`new-names.ts` makes the names that a typed line or field has and its list does not, inside the write of whatever uses them, so `transactions.ts`, `transfers.ts`, `receipts.ts` and `many-transactions.ts` call it.

The SQL that moves a product to another item is in `items.ts`, not in `products.ts`: merging two items moves their products too, and `products.ts` already imports `items.ts`.

## `src/shared`

- `shared/ui`: buttons, text fields, date fields with their calendar, selects and comboboxes (ours at the desktop width, the browser's below it), whether the window has that width (`use-desktop.ts`), the open state and the keys of a popup in a pane (`use-popup.ts`), key labels, the scroll area that every scrolling container uses (but not the text field of the quick line, nor the box around the add pane, which scrolls only on a phone), the logo, the groups and rows of Settings, opening and closing folded parts, the reason of a refused value (`field-error.tsx`), `Dialog` (`dialog.tsx`), which gives every dialog one look, holds the app's shortcuts and gives the focus back, the input of `TextField` on its own (`text-input.tsx`), for a place with no label above it, other primitives with their stories
- `shared/commands`: the command registry, shortcuts, the prefix and whether the app is armed, the pill that shows the key of a button, and the command palette
- `shared/panes`: the numbered pane a page wraps its parts in, which one is active, the pane keys, where each pane takes the keyboard back, keeping Tab inside a pane or the profile choice, the starts and the Enter key of a page with a list and a form, `ListRow` (`list-row.tsx`), the button of a row in such a list with its focus and chosen look, `BackToList` (`back-to-list.tsx`), the phone's way from pane 2 back to the list, and "Merge into" (`merge-into.tsx` and `merge-request.ts`), which asks for the row that the chosen one is merged into
- `shared/profile`: the profile that the tab has open, which `db`, the `profiles` and `backup` features and `main.tsx` read, and what Exit waits for before it leaves the page: the database's writes, which `db` gives, and what a feature still has to write
- `shared/password`: how a password is stretched into the key of a database and how a wrong one is told, which the `profiles` feature uses, and the file of a protected backup, which the `backup` feature writes and reads with the same key
- `shared/names`: a name that was typed and that its list does not have yet, a name written as one word with `_`, a noun with its article, the order of names outside SQL (`compare-names.ts`), and `Named`, the type of a row with an id and a name
- `shared/money`: the currency list and pure money maths: reading, formatting and converting amounts, an amount with its currency code as one text (`amount-text.ts`: signed, unsigned, or with only its minus, and in whole units with no code), a short one for the axis of a chart (`formatShort`), and the rate of a date from the rate list (`list-rate.ts`). `db` reads that rate with a lookup of its own, inside its writes
- `shared/quantity`: the six measures and how they convert, and pure maths on whole thousandths: reading and writing quantities and sizes, the price per unit and the amount from it
- `shared/category`: the icon set, the colour names, the component that draws a category icon on its colour, and the ids and names of the categories that the app itself makes (`built-in-categories.ts`)
- `shared/date`: today's calendar date on the device, how a date and a time are read, and every format they are written in, one function for each, and the month some months later (`calendar-date.ts`), a hook that moves it on at midnight (`use-today.ts`), and what a period of months is (`period.ts`)
- `shared/undo`: the one message with an Undo button or another action, its store, and `attempt` and `undo`, which show an `IntegrityError` in that message
- `shared/suggestions`: the popover of names under or above a text field, which name matches best, its keys, and a text field that only takes one of them
- `shared/backup`: what a backup holds, which `db` reads and writes and the `backup` feature puts in a file and checks
- `shared/download`: saving a text as a file (`save-file.ts`): through the browser's download, or in the desktop app through the system's save window. The safety copy of the desktop app does not use it: `write-to-downloads.ts` in `shared/desktop` writes that
- `shared/desktop`: whether this build is the desktop app (`is-desktop-app.ts`), which is Vite's mode `desktop`, the functions that ask Tauri for what a browser cannot do, and `end-workers-of-kept-pages.ts`, which `db` calls. `@tauri-apps/*` is imported only here
- `shared/errors`: `IntegrityError` and `NameTakenError`, which `db` throws, and `refusalOf`, for an edit in place
- `shared/form`: the glue between a pure check function and react-hook-form, `saveForm`, and the form that tries a typed password
- `shared/lib`: small helpers: `cn`, and a count with its digit groups (`count-text.ts`)
