# 04: The backup reminder

**What to build:** the app knows whether something changed since the last backup, and shows the reminder line of ticket 01 on every page when the last backup is older than the set number of days and something changed. The days are set in Settings: 7 by default, another number, or off.

Spec: `../spec.md` (Device settings; The reminder and the offer; Settings page; Further Notes on the watcher; user stories 25 to 28, 31, 32).

**Blocked by:** 01 (the reminder line and its place), 03 (a restore must leave the flag off)

**Status:** ready-for-agent

- [ ] A change to any backed-up table turns "changed since the last backup" on, from one place in the database layer and not from each write function
- [ ] A backup turns it off. A restore leaves it off: its own write does not turn it back on. Both are tested on real SQLite
- [ ] A pure rule, with the clock passed in, says whether the reminder is due: not when off, not when nothing changed, not when the last backup is recent enough, and counted from the day the database was created when there is no backup yet
- [ ] The reminder line shows in the app shell at the place chosen in ticket 01, at laptop and phone width, and "Back up now" on it makes the backup and removes the line
- [ ] The Backup group of Settings sets the days, with an "off" choice, 7 when never set
- [ ] The reminder days stay on the device and are not in a backup
