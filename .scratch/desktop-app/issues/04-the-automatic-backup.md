# 04: The automatic backup

**What to build:** the **Desktop app** writes a **Backup** by itself into `Documents/MoneyTale`: ten minutes after my last change, and when I close the window. It writes only when something changed since the last automatic backup, and never while the app is empty. It counts as the last backup for the reminder, and the settings show when it last ran. The **Web app** has none of this.

Spec: `../spec.md` (The automatic backup; Testing Decisions; user stories 33 to 39, 42, 43, 48, 51, 53, 55, 56).

**Blocked by:** 02

**Status:** resolved

- [x] Ten minutes after a change with no further change, `Documents/MoneyTale/money-tale-<today>.json` holds the same text a manual **Backup** would
- [x] A further change inside the ten minutes starts the wait again
- [x] Closing the window while something has changed since the last automatic backup writes the file before the window goes. Cmd+Q does the same. Both are checked by hand in the built app
- [x] Nothing is written when nothing changed since the last automatic backup, on a wait that ended or on closing
- [x] Nothing is written while the app holds no wallets and no transactions
- [x] A later run on the same day replaces that day's file
- [x] The folder is made when it is missing and no automatic backup has been written yet
- [x] The automatic backup has its own "changed since the last automatic backup" mark and its own stored time, kept as device settings and left out of a **Backup**. A manual "Back up now" does not turn the mark off
- [x] A successful automatic backup also saves the time of the last backup and turns "changed since the last backup" off, so the reminder stays quiet
- [x] A restore turns the automatic mark on, so the restored data reaches the folder
- [x] When the write fails, both marks stay as they were and nothing else happens. The message for it is ticket 07
- [x] The Backup group of Settings shows the time of the last automatic backup, or "never", in the **Desktop app** only
- [x] In the **Web app**, nothing of the automatic backup runs or shows
- [x] The rule for when a backup is due is a pure function with unit tests, the marks and times have tests on real SQLite, and the wait and the close are tested with fake timers

## Answer

`AutomaticBackup` in the backup feature starts the ten minutes on every change and writes before the window closes. The root route mounts it above the first start question, because a **Backup** can be restored there. It goes through the same `saveBackup` as "Back up now", with its own mark and time in `src/db/backup.ts`.

- **Cmd+Q:** the Quit of macOS ends the app without telling the page. `src-tauri/src/main.rs` replaces that one menu item with one that closes the window.
- **Hidden window:** macOS suspends a hidden page after some minutes, so `tauri.conf.json` turns that off.
- **Dev window:** it writes into `Documents/MoneyTale-dev`, so that test data never replaces a real file.
- **Start of the app:** it starts the ten minutes too. Quitting from the Dock, logging out and shutting down close no window, so what they leave is written then.
- **Checked in a real Tauri window** on 2026-12-27, in a throwaway build with a temporary home folder: the Quit menu item (clicked, not pressed as Cmd+Q) and the close button each wrote the file before the app went, the second run replaced it, a folder that was gone was not made again and did not keep the window open, and with the window hidden the file came after ten minutes.
- **Not checked yet:** the real Documents folder, where macOS may ask once for access. Ticket 08 has it.
- **Known and left:** if the save window of "Back up now" stays open while an automatic backup is written, Cancel turns the mark of the reminder on again, and Save sets "Last backup" to the earlier time.
