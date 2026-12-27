# 06: Choosing the backup folder

**What to build:** in the **Desktop app**, the settings show the folder the automatic backup writes into, and a button opens the system's folder window so I can choose another. The folder is a **Device setting**, and the one I chose still works after I quit and reopen the app.

Spec: `../spec.md` (The automatic backup, "The folder" and "A chosen folder after a restart"; user stories 42, 44 to 47).

**Blocked by:** 04

**Status:** resolved

- [x] The Backup group of Settings shows the folder in use, `Documents/MoneyTale` until another is chosen, in the **Desktop app** only
- [x] A button there opens the system's folder window. Choosing a folder makes the next automatic backup go there; Cancel changes nothing
- [x] The button has a name and is reached by keyboard like the other settings
- [x] The folder is a **Device setting**: it is not in a **Backup**, and a restore leaves it as it was
- [x] The app is given the right to write into the chosen folder again after a restart, without asking. The check of this by hand in the built app is in ticket 08
- [x] Choosing a folder does not move or delete the files in the old one
- [x] A chosen folder that is later missing is not made again: the write fails, as in ticket 04
- [x] It works in light and dark and is readable at phone width

## Answer

`AutomaticBackupFolder` in the Backup group shows the folder, with a "Choose folder" button. The choice is the device setting `automatic-backup-folder`, which `writeAutomaticBackup` reads at every run. Only the default folder is ever made, and only before the first automatic backup.

- **The right after a restart:** Tauri's plugin `persisted-scope` keeps what the system's windows granted. That is also every folder chosen before and every file chosen in the save window, not only the folder in use.
- **Checked with the real plugins** on 2026-12-27, in a throwaway build with a temporary home folder and a small page in place of the app: the folder was refused before it was chosen, and after a restart the page could write, list and delete there, while another folder was refused. The choice was made in code, as the folder window does it. The window itself was not opened.
- **Checked in Chrome** with Tauri replaced: Cancel, choosing, the keyboard, a long path, light and dark, and phone width.
- **Not checked yet:** the folder window and a restart of the built app. Ticket 08 has the restart.
- **Known and left:** choosing a folder writes nothing by itself. The new folder gets its first file after the next change.
