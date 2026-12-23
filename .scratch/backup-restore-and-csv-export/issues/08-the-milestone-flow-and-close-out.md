# 08: The milestone flow and close-out

**What to build:** the proof that the milestone holds together, and its paperwork. One end-to-end test walks the main flow offline, the big-data times are measured once, the docs are brought up to date, and the user times a real evening of entering in the hosted app.

Spec: `../spec.md` (Testing Decisions, 4 and "Hands-on"; Further Notes). Milestone: `docs/milestones/11-backup-restore-and-csv-export.md`, and "Every milestone is done only when" in `docs/milestones/README.md`.

**Blocked by:** 03, 04, 05, 06, 07

**Status:** ready-for-agent

- [ ] One end-to-end test, offline: enter a few transactions, back up and read the downloaded file, change and delete something, restore the file through the summary, receive the safety copy, and find the first state back after a reload
- [ ] The same test exports a search as CSV and reads the file
- [ ] A short run at phone width restores the same file and shows its data
- [ ] With 20,000 transactions in the built app, a backup and a restore are timed once and the numbers are written under `## Comments` here. Nothing is tuned unless it is clearly slow
- [ ] `GLOSSARY.md` has **Backup** and **Safety copy**
- [ ] `docs/architecture.md` describes the `backup` feature and the new database file as built
- [ ] `pnpm check` passes
- [ ] **By the user:** the evening with 4 long receipts is entered by hand in the hosted app, and its time is written into the milestone file
- [ ] The boxes of the milestone file are ticked, each only when it is true
