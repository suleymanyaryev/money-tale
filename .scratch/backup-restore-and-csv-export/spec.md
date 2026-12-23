# Backup, restore and CSV export

Status: ready-for-agent

Milestone: `docs/milestones/11-backup-restore-and-csv-export.md`. Product rules: the sections "Backup, restore and CSV export", "Phone" and "Settings" of `docs/planning/feature-scope.md`. Tables: `docs/planning/data-model.md` (the "In a backup" column and "Settings"). Decisions already made: `docs/adr/0003-version-1-tables-are-shaped-for-sync.md`. Words in **bold** are defined in `GLOSSARY.md`.

The open points were settled with the user on 2026-12-23. They are marked "(settled)" below.

## Problem Statement

Everything I enter lives in one browser on one laptop. If the browser clears its storage, the disk dies or I make a big mistake, it is gone, so I cannot stop using MoneyLover yet. I also cannot take my data anywhere: not to the phone to look at it, and not into a spreadsheet when I want to work on some transactions myself. And the app still runs only from my own machine, not from an address I can install it from.

## Solution

"Back up now" downloads all my data as one readable file. "Restore" takes such a file, shows me what is in it, saves a safety copy of what I have now, and then replaces everything. A file that is damaged, foreign or from a newer app is refused and nothing changes.

The app tells me, quietly, when my last backup is old and something has changed, and offers a backup when I finish entering. When I search for transactions, one button gives me the matches as a CSV file.

The app lives at one permanent hosted address. I install it from there on the laptop, it updates from there, and on the phone I restore a laptop backup to look at my data.

## User Stories

### Backing up

1. As the user, I want one action that downloads all my data as one file, so that I have a copy outside the browser.
2. As the user, I want the file named with its date, such as `money-tale-2026-12-20.json`, so that I can tell backups apart in a folder.
3. As the user, I want the file to be readable JSON, so that I can open it and trust what is in it.
4. As the user, I want the backup to hold every wallet, transaction, category, item, product, unit, person, event, tag, shop, rate and receipt, with their links, so that nothing is missing after a restore.
5. As the user, I want the **Data settings** in the backup, so that the **Main currency** comes back with the data.
6. As the user, I want no **Device setting** in the backup, so that my theme and later my scanning key never travel in a file.
7. As the user, I want "Back up now" in Settings, in the command palette and in the reminder, so that it is always one step away.
8. As the user, I want to see in Settings when I last backed up, so that I know where I stand.
9. As the user, I want the backup to work with the network off.

### Restoring

10. As the user, I want to choose a backup file in Settings, from the command palette or on the first start screen, so that I can bring my data back.
11. As the user, I want to see the file's date, its number of transactions, its wallets with their balances and the date of its last transaction before anything changes, so that I know I picked the right file.
12. As the user, I want to confirm before anything is replaced, and to be able to cancel with nothing changed.
13. As the user, I want the app to download a safety copy of my current data just before replacing it, so that a wrong restore can be taken back.
14. As the user, I want no safety copy when the app is empty, so that a first restore leaves no useless file.
15. As the user, I want the restore to replace everything and merge nothing, so that the result is exactly the file.
16. As the user, I want the same wallets, balances, debts and transactions after a restore as when the backup was made.
17. As the user, I want my theme and my reminder days left as they are on this device.
18. As the user, I want a file from an older app version to restore, so that an old backup is never useless.
19. As the user, I want a file from a newer app version refused with "update the app first", so that the app never drops data it does not understand.
20. As the user, I want a damaged file refused whole with a plain reason, so that I never end up with half of my data.
21. As the user, I want a file that is not a Money Tale backup refused the same way.
22. As the user, I want a restore that fails midway to leave my current data as it was.
23. As the user, I want to do the whole restore by keyboard.
24. As the user, I want the app to show the restored data at once, without a reload, and to say "Backup restored".

### The reminder and the offer

25. As the user, I want a quiet line on every page when my last backup is older than my set number of days and something has changed since, so that I do not forget.
26. As the user, I want no reminder when nothing has changed since the last backup, however old it is, and none while the app is empty.
27. As the user, I want the reminder to go away as soon as I back up.
28. As the user, I want to set the number of days, 7 by default, or turn the reminder off.
29. As the user, I want "Back up now" offered when I leave the entering place after adding or changing rows, if my last backup is older than a day.
30. As the user, I want that offer never to block me, take the Undo key, or ask twice for the same visit.
31. As the user, I want no reminder right after a restore, so that the phone does not nag about a copy it just received.
32. As the user, I want the reminder to count from the day the data began when I have never backed up.

### CSV

33. As the user, I want a button beside the total of the matches that downloads them as a CSV file, so that I can work on them in a spreadsheet.
34. As the user, I want every match in the file, not only the ones drawn on the screen.
35. As the user, I want one row per transaction with names instead of ids.
36. As the user, I want amounts as plain signed numbers with their currency in its own column, so that a spreadsheet can sum them.
37. As the user, I want Turkmen and Russian names to read correctly when Excel opens the file.
38. As the user, I want the people and tags of a transaction in one cell each.
39. As the user, I want both halves of a **Transfer** and its **Fee** as their own rows that share an id, so that I can pair or filter them.
40. As the user, I want the lines of one **Receipt** to share an id, so that I can group them.
41. As the user, I want the export in the command palette too, available only while a search is on.

### The phone

42. As the user, I want to restore a laptop backup on the phone, so that I can look at my data there.
43. As the user, I want the Backup group of Settings and the summary readable at phone width.

### The hosted app

44. As the user, I want the app at one permanent address, so that my data never has to move.
45. As the user, I want to install it from that address on the laptop.
46. As the user, I want a new version to arrive there by itself and wait for me behind the update prompt, as today.
47. As the user, I want the hosted app to open and work with the network off after the first visit.

## Implementation Decisions

### The backup file

- One JSON document, indented so that it reads. Its top holds: a marker that says it is a Money Tale backup, the database version (the number of the last migration that ran), the app version that wrote it, the time it was made, and `tables`.
- `tables` maps each table's name to its rows, and a row maps column names to values exactly as stored: money in minor units, quantities in thousandths, ids as they are.
- It holds every released table except `settings` and `app_meta`: today the sixteen data tables and `data_settings`. The list is taken from the schema, not written a second time, so a later table is in the backup by default.
- The database version travels in the top of the file, not as `app_meta` rows.
- All tables are read in one write transaction that also turns "changed since the last backup" off, so the file is one moment of the data and a change that it lacks turns the flag on again.
- The file name is `money-tale-<today>.json`. The safety copy is `money-tale-<today>-before-restore.json` (settled).
- Downloading is a plain browser download. The app cannot know whether the user kept the file, so starting the download counts as the backup: it sets the time of the last backup. The flag is already off from reading the tables, and goes on again if the file cannot be made or its download cannot start.

### Reading and checking a file

A pure function takes the file's text and the app's schema and database version, and returns either the checked backup with its summary, or a refusal with its reason. Nothing is written before it succeeds.

- **Not a backup:** the text is not JSON, or the marker is missing. Message: this is not a Money Tale backup.
- **Damaged** (settled): the marker is there but the shape is wrong: `tables` is missing, a table is not a list of rows, a row has no id, a value is not of its column's type (text, whole number, number, or empty), or a wallet or a rate has no currency. There is no checksum, and ids are not checked against the rows they point to.
- **Newer** (settled): the file's database version is higher than the app's, or the file holds a table or a column the app does not know, or a currency the app does not know, in a wallet, a rate, the main currency or an original amount. Message: update the app first. The last two matter because a new table, column or currency needs no migration here.
- **Older:** a table or column the app knows and the file lacks is read as no rows or an empty value. A lower database version is fine.

The summary is worked out from the file alone: the time it was made, the number of transactions, each wallet that is not archived with its balance (opening balance plus its transactions) in its currency, and the date of the last transaction.

### Restoring

- The steps: choose a file, see the summary or the refusal, confirm, safety copy, replace.
- The safety copy is an ordinary backup of the current data under the safety name. It is skipped when the app is empty, which means no wallets and no transactions. The app does not ask a second time after it (settled).
- Replacing is one write transaction: delete every row of every table that a backup holds, insert the file's rows, set the database version to the file's, and run the app's migrations from there. A failure changes nothing. Running the migrations is what makes an older file restore.
- `settings` rows are kept, with these changes in the same write (settled): "changed since the last backup" off, the time of the last backup set to the time the file was made, and the add pane's remembered wallet, the unsent quick-line text and the open receipt cleared, because they may point at rows that are gone. So a restore also closes the open receipt, which the user accepted on 2026-12-23. The theme, the reminder days and the add pane's date stay.
- The fact "stored on this device since" stays the device's own.
- Every other open tab reloads once the restore is written, since its batch, fields and lists are of the data before, and a wallet that is gone crashes it.
- The message "Backup restored" takes the place of an Undo message, since what that would undo is gone. It stays while the page starts over. Stores that hold a chosen row are left alone, as pages already cope with a chosen row that was deleted.
- There is no undo of a restore. The safety copy is the way back.
- The first start screen has "Restore a backup" too, with the same dialog and refusals. The app is empty there, so there is no safety copy, and the main currency comes with the file.

### Device settings

Three keys in `settings`, as `docs/planning/data-model.md` already lists: backup reminder days (a number, or off; 7 when not set), the time of the last backup, and "changed since the last backup". No table or column is released, and no migration is needed.

"Changed since the last backup" is turned on in one place in the database layer, by watching the backed-up tables for changes, not by a call in every write function. A restore and a backup turn it off, and the restore's own write must not turn it back on. Several tabs may each set it; that is harmless.

### The reminder and the offer

Pure rules, with the clock passed in:

- The reminder is due when the reminder is not off, something changed since the last backup, and the last backup is older than the set days. With no backup yet, the day the database was created stands in for the last backup. It is never due while the app is empty, as for the safety copy.
- The offer is due when rows were added or changed in the add pane during this visit and the last backup is older than a day, or there is none.

Where they show (settled):

- The reminder is a quiet line in the app shell on every page, at laptop and phone width: how old the last backup is and a "Back up now" button. It has no dismiss button and goes away after a backup. It is a strip over the page, the same at laptop and phone width (chosen by the user on 2026-12-23).
- Leaving the entering place is closing the add pane or going to another page. Only rows added or changed in the add pane count; edits in the details pane do not. The offer uses the app's one message bar with "Back up now" as its action, so it takes the place of a still-showing Undo message. Its button has no key: the Undo key (prefix u) is not the offer's. It shows once per visit.

### Settings page

A new "Backup" group, mounted from the new feature as the currency sections are: the time of the last backup (or "never"), "Back up now", "Restore a backup", and the reminder days with an "off" choice. The days are saved on leaving the field or on Enter, a whole number of at most four digits, and anything else goes back to the saved number. The summary and the refusal show in a dialog over the page.

### CSV (settled)

- A "CSV" button beside the total of the matches, shown only while a search is on, and a command in the palette under the same condition. It exports every match of the current filters.
- The file is `money-tale-transactions-<today>.csv`: comma-separated, UTF-8 with a byte order mark, a header row, quotes around any cell with a comma, a quote or a line break.
- One row per transaction. Columns, in order: date, wallet, amount, currency, category, parent category, item, product, quantity, unit, size, size unit, people, tags, event, shop, note, to finish, period start, period end, original amount, original currency, rate, receipt id, transfer id.
- Amounts are signed decimals with a dot and no thousands separator, such as `-12.50`. Quantities and sizes are decimals. People and tags are joined with `, `. "To finish" is `yes` or empty. Empty values are empty cells.
- A **Transfer** is two rows and its **Fee** a third, sharing the transfer id. A receipt's lines share the receipt id. These two are the only ids in the file.
- The rows come from one query in the database layer that joins the names; the text is built by a pure function.

### Commands

"Back up now" and "Restore a backup" are in the command palette on every page. "Export the matches as CSV" is there while a search is on. None gets a prefix key.

### Where the code goes

- A new feature `backup`: the Settings group, the restore dialog, the reminder line, the rules (reading a file, the summary, when the reminder and the offer are due), and the helpers that download a file and read a chosen one. The app shell mounts the reminder, the settings feature mounts the group, and the currencies feature mounts "Restore a backup" on the first start screen.
- One new file in the database layer for reading every table, replacing everything and the three settings.
- The CSV button, its query and its text belong to the `transactions` feature and the database layer's finding code. The transactions feature calls the backup feature for the offer.
- `docs/architecture.md` gets the new feature in its table. `GLOSSARY.md` gets **Backup** and **Safety copy**.

### Hosting (settled)

- Cloudflare Pages at a `*.pages.dev` address, `money-tale.pages.dev` if it is free. The host's Git integration builds and publishes every push to `main`. No workflow file is added to the repo.
- The build is `pnpm build` with output `dist`, on the Node version of `mise.toml`. `public/_headers` and `public/_redirects` already fit this host.
- Preview deployments of branches get their own addresses and so their own, separate data. Real data is entered only at the permanent address.
- The address is written into `README.md` once it exists.

## Testing Decisions

A good test checks what the user can rely on: this data comes back from this file, this file is refused and nothing changed, this CSV has these cells. It does not check how the file is walked or how components are split.

The seams are the existing ones, agreed with the user. No new seam.

1. **Pure functions (most tests).** Prior art: the quick-line reader, the money maths, the month flows.
   - reading a file: a good one and its summary; not JSON; no marker; each damaged shape; a higher database version; an unknown table; an unknown column; an older file that lacks a table and a column
   - the summary: balances from opening balances and transactions in two currencies, archived wallets left out, no transactions at all
   - the reminder: each of off, nothing changed, too recent, due, and never backed up; the offer the same way
   - the CSV text: every column filled; empty values; a note with a comma, a quote and a line break; Turkmen and Russian names; negative, zero and whole amounts; several people and tags; the byte order mark
2. **Database functions on real SQLite (the seam that carries the milestone).** Prior art: the transactions, transfers and migrations tests.
   - back up a database with wallets, transfers with a fee, debts, a receipt with people and tags, products with sizes, rates and the main currency; restore into an empty one; every backed-up table is equal row for row, and the wallet balances and debt balances are equal
   - the backup holds every table of the released list in the schema test except `settings` and `app_meta`, so a table released later cannot be forgotten
   - no `settings` row is in the file; after a restore the theme and reminder days are as before, the flag is off, the last backup time is the file's, and the add pane's wallet and quick-line text are gone
   - a file with a lower database version is restored and the later migrations ran over it, with a test list of migrations
   - a restore that throws midway leaves every table as it was
   - restoring over existing data leaves nothing of the old data
   - a write to a backed-up table turns the flag on; a backup turns it off
   - the CSV query: names for every id, parent category, people and tags of a row, both halves of a transfer and its fee
3. **Rendered components, with the database functions replaced.** Prior art: the Settings page test and the Transactions page test. The Backup group; the dialog with a summary, with each refusal, cancel and confirm by keyboard; the reminder line shown and hidden; the offer after leaving the add pane with and without added rows; the CSV button only while a search is on.
4. **One end-to-end test, offline.** Prior art: the milestone 4 to 10 flows. Enter a few transactions, back up and read the downloaded file, change and delete something, restore the file, see the summary, get the safety copy, and find the first state back after a reload. Then export a search as CSV and read the file. A second, short run at phone width restores the same file from the first start screen.

Stories: the restore dialog (summary, each refusal), the reminder line.

Hands-on, by the user, not by an agent:

- Create the Cloudflare Pages project and connect the repo. The ticket for it carries a short walkthrough: project name, production branch `main`, build command, output folder, Node version.
- At the hosted address: install on the laptop, switch the network off and reload, publish a small change and accept the update prompt.
- Enter the evening with 4 long receipts by hand in the hosted app and write the time into the milestone file.

## Out of Scope

- Receipt photos in or beside the backup (milestone 12).
- Automatic backup to a folder, and a password on the file.
- Sync. The phone's copy is one-way and goes stale.
- Merging a backup into existing data, or restoring only a part.
- Restoring from a CSV. A CSV of a month with no search on.
- A "delete everything" button.
- A checksum in the file, and checking that every id points to an existing row.
- A custom domain, publishing by version tag, and end-to-end tests against the hosted address.

## Further Notes

- The watcher that turns "changed since the last backup" on reports after a write has committed. A restore's own write will reach it too, so the restore needs a way to keep the flag off. Find the plainest one and test it on real SQLite.
- No backup exists before this milestone, so the oldest file in the world has today's database version. Restoring an older file is still built and tested now, because the first migration after this milestone depends on it.
- From milestone 12 on, every milestone's "done when" list includes "new tables and columns are in the backup and come back on restore". Taking the table list from the schema and the released-list test above are what keep that cheap.
- With 20,000 transactions the file is some megabytes and a restore is one large write. Time both once in the built app and write the numbers into the ticket. Nothing is tuned unless it is clearly slow.
- Data belongs to the address. Nothing real is entered before the permanent address is live and the install was checked there.
