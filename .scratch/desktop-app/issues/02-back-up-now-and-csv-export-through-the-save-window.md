# 02: "Back up now" and CSV export through the save window

**What to build:** in the **Desktop app**, "Back up now" and the CSV export of the matches open the system's save window with the file name the **Web app** uses. Save leaves the file where I chose. Cancel does nothing and says nothing. This is the first ticket that talks to Tauri, so it also brings the one folder that may import it and the rule that checks this.

Spec: `../spec.md` (One place for Tauri; Saving a file; Testing Decisions; user stories 13 to 23, 58).

**Blocked by:** 01

**Status:** resolved

- [x] Every `@tauri-apps/*` import is in `src/shared/desktop`. A dependency-cruiser rule fails `pnpm check` on such an import anywhere else, and `docs/architecture.md` has a line for the rule
- [x] The shared function that hands over a file answers whether the file was saved. In the **Web app** it clicks a download link as today and answers saved
- [ ] In the **Desktop app**, "Back up now" opens the save window with `money-tale-<today>.json` proposed, in the folder macOS remembers (moved to ticket 08)
- [x] After Save, the file holds the same text as a **Backup** of the **Web app**, and the time of the last backup is the time the file was made
- [x] After Cancel, there is no file, the time of the last backup is unchanged, "changed since the last backup" is on again if it was on before, and no message shows
- [x] When the file cannot be written, "Could not back up" shows and "changed since the last backup" is on again if it was on before
- [ ] In the **Desktop app**, the CSV export opens the save window with `money-tale-transactions-<today>.csv` proposed. After Save the file opens in Numbers with Cyrillic and Turkmen letters right. After Cancel nothing happens and nothing shows (moved to ticket 08)
- [x] In the **Web app**, "Back up now", the **Safety copy** and the CSV export download as today, and their existing tests pass unchanged
- [x] The tests of the features replace only the functions of `src/shared/desktop`. Those functions are tested with Tauri's own mock of its bridge
- [ ] Save and Cancel are checked once by hand in the built app for both files (moved to ticket 08)

## Answer

"Back up now" and the CSV export hand their file to `saveFile` in `src/shared/download`, which downloads it in the **Web app** and opens the save window in the **Desktop app**, through `saveTextFile` in `src/shared/desktop`. Tauri's dialog and file plugins do the work, and the app may write only to a file chosen in the save window. `pnpm check` passes.

- **Not checked yet:** nobody has used the save window in the built app. On 2026-12-27 the user moved that check to ticket 08, so the three criteria without a tick are open there.
- **Safety copy until ticket 03:** in the **Desktop app** it goes through the save window too, and Cancel there stops the restore with "Could not restore. Nothing was changed." Ticket 03 replaces this, with its test in `restore-backup.test.tsx`.
- **While the save window is open,** "changed since the last backup" is off. If the app quits then, it stays off until the next change.
- **A CSV file that cannot be written** shows "Could not export." No criterion asks for it; the user agreed to it on 2026-12-27.
