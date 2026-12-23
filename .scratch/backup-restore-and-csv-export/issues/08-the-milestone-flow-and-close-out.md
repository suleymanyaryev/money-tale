# 08: The milestone flow and close-out

**What to build:** the proof that the milestone holds together, and its paperwork. One end-to-end test walks the main flow offline, the big-data times are measured once, the docs are brought up to date, and the user times a real evening of entering in the hosted app.

Spec: `../spec.md` (Testing Decisions, 4 and "Hands-on"; Further Notes). Milestone: `docs/milestones/11-backup-restore-and-csv-export.md`, and "Every milestone is done only when" in `docs/milestones/README.md`.

**Blocked by:** 03, 04, 05, 06, 07

**Status:** ready-for-human

- [x] One end-to-end test, offline: enter a few transactions, back up and read the downloaded file, change and delete something, restore the file through the summary, receive the safety copy, and find the first state back after a reload
- [x] The same test exports a search as CSV and reads the file
- [x] A short run at phone width restores the same file and shows its data
- [x] With 20,000 transactions in the built app, a backup and a restore are timed once and the numbers are written under `## Comments` here. Nothing is tuned unless it is clearly slow
- [x] `GLOSSARY.md` has **Backup** and **Safety copy**
- [x] `docs/architecture.md` describes the `backup` feature and the new database file as built
- [x] `pnpm check` passes
- [ ] **By the user:** the evening with 4 long receipts is entered by hand in the hosted app, and its time is written into the milestone file
- [ ] The boxes of the milestone file are ticked, each only when it is true

## Comments

- 2026-12-23, timed in the built app in Chrome with the 20,000 transactions of `pnpm speed` (a file of 21.9 MB), median of 7 runs: "Back up now" to the download 0.41 s (worst 0.43 s); choosing that file to its summary 0.12 s (worst 0.13 s); "Restore" to the dialog closing, with the safety copy, 1.80 s (worst 1.84 s). Ticket 03 had measured 0.4 s and 1.3 s. Nothing was tuned.
- `pnpm build && pnpm speed`, run once after that at a system load of 1.4 to 2.8, passed. No search and no work in a search took over 200 ms: the slowest was "nearly everything" `>0.01`, 138 ms median and 157 ms worst (139 and 161 at the end of milestone 10). A plain month is as before: another month 42 ms, opening the app 2.0 s.

### The review of the milestone and its fixes

Behaviour, each with a test that failed before the fix:

- **1 fixed.** An unknown main currency, original currency or rate currency is refused as "newer", as an unknown wallet currency was. A wallet or a rate without a currency is "damaged". The rule is in the spec.
- **2 fixed for taking out.** A line taken out of a receipt in the grid counts for the backup offer. "Add to the open receipt" cannot start from the add pane: while a receipt is open the grid holds only its lines.
- **3 fixed.** "Changed since the last backup" goes on again when the file cannot be made or its download cannot start. Ticket 02 says "write transaction".
- **4 fixed.** "Add" leaves the keyboard in the search line until the click. Elsewhere it takes it as before, so that a field being edited keeps its value.
- **5 fixed.** The "Back up now" command is left out while the message offers one.
- **6 fixed.** In the built app, the other tab crashed to "Something went wrong!" after a restore, with or without an unsaved row: its wallets are read again before its transactions, and a row looked up a wallet that was gone. Every other tab now reloads once the restore is written. A single tab that restored from the palette on the Transactions page did not crash in three tries. An end-to-end test has the two tabs.

Code:

- **7 to 16 fixed.** For 12, the grid's cell edit moved out of the component into `grid-cell-edit.ts`. For 15, the shape of a backup is in `shared/backup`.
- **17 done.**

Found and left, from an earlier milestone: deleting a wallet that has no transactions while an unsaved batch row names it makes the batch grid crash.

### The hands-on test and its fixes

2026-12-24, the built app tried by hand in a browser. The user approved the fixes; each has a test that failed before it.

1. **Crash, older than this milestone and left by the review above.** Deleting a wallet that a row not saved yet names made the whole app fail. The row now stays with what was typed, its wallet cell empty, for another wallet to be chosen. Deleting a category, item, product, unit, person, event, tag or shop that such a row names does not crash: its cell shows nothing and the database refuses to save the row until another one is chosen or the row is deleted.
2. **Older.** A long wallet name widened the list through the select of the wallet shown, under the pane at laptop width and past the window on a phone.
3. The reminder days are saved on leaving the field or on Enter, not while typing.
4. An empty app shows no reminder.
5. A restore is followed by "Backup restored".
6. The first start screen has "Restore a backup".
7. The backup offer takes no key, so prefix u no longer downloads a backup.

