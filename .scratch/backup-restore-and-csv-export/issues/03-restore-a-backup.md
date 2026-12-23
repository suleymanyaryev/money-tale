# 03: Restore a backup

**What to build:** the user chooses a backup file in Settings or from the command palette, sees its summary in the dialog of ticket 01, and confirms. The app downloads a safety copy of the current data and then replaces everything with the file. A file that is damaged, not a Money Tale backup, or from a newer app is refused whole and nothing changes.

Spec: `../spec.md` (Reading and checking a file; Restoring; Commands; Further Notes on older files; user stories 10 to 24, 42, 43).

**Blocked by:** 01 (the dialog), 02 (the file and the safety copy)

**Status:** ready-for-agent

- [x] A pure function, built test-first, turns the file's text into a checked backup with its summary, or a refusal: not JSON or no marker; a damaged shape (no `tables`, a table that is no list of rows, a row without an id, a value of the wrong type); a higher database version, an unknown table or an unknown column, with "update the app first"
- [x] A table or column that the app knows and the file lacks is read as no rows or an empty value
- [x] The summary has the time the file was made, the number of transactions, each wallet that is not archived with its balance in its currency, and the date of the last transaction
- [x] On confirm, a safety copy named `money-tale-<today>-before-restore.json` is downloaded first, unless the app has no wallets and no transactions
- [x] Replacing is one write: every backed-up table is emptied, the file's rows are inserted, the database version is set to the file's, and the app's migrations run from there. A failure midway leaves every table as it was
- [x] On real SQLite: backing up a database with transfers and a fee, debts, a receipt with people and tags, products, rates and the main currency, and restoring into an empty one, gives every table equal row for row, and equal wallet and debt balances
- [x] On real SQLite: restoring over other data leaves nothing of it; a file with a lower database version has the later migrations run over it (with a test list of migrations)
- [x] The theme, the reminder days and the add pane's date stay. The add pane's remembered wallet and the unsent quick-line text are cleared. The time of the last backup becomes the time the file was made
- [x] "Stored on this device since" stays the device's own, and the Undo message is cleared
- [x] The restored data shows at once, without a reload
- [x] "Restore a backup" is in the Backup group and in the command palette, and the whole flow works by keyboard and at phone width
