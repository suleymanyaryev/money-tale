# 02: Back up now

**What to build:** one action downloads all the data as one readable file, `money-tale-<today>.json`. It is in a new "Backup" group of the Settings page, which also shows when the last backup was made, and in the command palette on every page.

Spec: `../spec.md` (The backup file; Device settings; Settings page; Commands; Where the code goes; user stories 1 to 9).

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] The file is indented JSON with the Money Tale marker, the database version, the app version, the time it was made, and `tables` with every row as stored
- [x] It holds every released table except `settings` and `app_meta`. The list comes from the schema, and a test against the released list of the schema test fails when a table is left out
- [x] No device setting is in the file
- [x] All tables are read in one write transaction, which also turns "changed since the last backup" off
- [x] Starting the download saves the time of the last backup. If it cannot start, "changed since the last backup" goes on again
- [x] The Backup group of Settings shows the time of the last backup, or "never", and the "Back up now" button
- [x] "Back up now" is in the command palette on every page
- [x] It works with the network off
- [x] A new `backup` feature holds this, and `docs/architecture.md` lists it
