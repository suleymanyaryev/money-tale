# 08: The milestone flow and close-out

**What to build:** the proof that the milestone holds together, and its paperwork. One end-to-end test walks the main flow offline, the big-data times are measured once, the docs are brought up to date, and the user times a real evening of entering in the hosted app.

Spec: `../spec.md` (Testing Decisions, 4 and "Hands-on"; Further Notes). Milestone: `docs/milestones/11-backup-restore-and-csv-export.md`, and "Every milestone is done only when" in `docs/milestones/README.md`.

**Blocked by:** 03, 04, 05, 06, 07

**Status:** ready-for-agent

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
