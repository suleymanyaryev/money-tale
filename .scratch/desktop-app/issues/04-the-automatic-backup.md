# 04: The automatic backup

**What to build:** the **Desktop app** writes a **Backup** by itself into `Documents/MoneyTale`: ten minutes after my last change, and when I close the window. It writes only when something changed since the last automatic backup, and never while the app is empty. It counts as the last backup for the reminder, and the settings show when it last ran. The **Web app** has none of this.

Spec: `../spec.md` (The automatic backup; Testing Decisions; user stories 33 to 39, 42, 43, 48, 51, 53, 55, 56).

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] Ten minutes after a change with no further change, `Documents/MoneyTale/money-tale-<today>.json` holds the same text a manual **Backup** would
- [ ] A further change inside the ten minutes starts the wait again
- [ ] Closing the window while something has changed since the last automatic backup writes the file before the window goes. Cmd+Q does the same. Both are checked by hand in the built app
- [ ] Nothing is written when nothing changed since the last automatic backup, on a wait that ended or on closing
- [ ] Nothing is written while the app holds no wallets and no transactions
- [ ] A later run on the same day replaces that day's file
- [ ] The folder is made when it is missing and no automatic backup has been written yet
- [ ] The automatic backup has its own "changed since the last automatic backup" mark and its own stored time, kept as device settings and left out of a **Backup**. A manual "Back up now" does not turn the mark off
- [ ] A successful automatic backup also saves the time of the last backup and turns "changed since the last backup" off, so the reminder stays quiet
- [ ] A restore turns the automatic mark on, so the restored data reaches the folder
- [ ] When the write fails, both marks stay as they were and nothing else happens. The message for it is ticket 07
- [ ] The Backup group of Settings shows the time of the last automatic backup, or "never", in the **Desktop app** only
- [ ] In the **Web app**, nothing of the automatic backup runs or shows
- [ ] The rule for when a backup is due is a pure function with unit tests, the marks and times have tests on real SQLite, and the wait and the close are tested with fake timers
