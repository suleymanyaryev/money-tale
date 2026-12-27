# 05: The automatic backup keeps the newest 30 files

**What to build:** the folder of the automatic backup does not grow without end. After each automatic backup, the newest 30 **Backup** files stay and older ones are deleted. Nothing else I keep in that folder is touched.

Spec: `../spec.md` (The automatic backup, "Keeping 30"; user stories 40, 41).

**Blocked by:** 04

**Status:** resolved

- [x] After a successful automatic backup into a folder with 31 files named `money-tale-<date>.json`, the one with the oldest date in its name is gone and 30 remain
- [x] With 30 or fewer such files, none is deleted
- [x] "Newest" goes by the date in the name, not by when the file was last written
- [x] A file whose whole name does not fit `money-tale-<date>.json` is never deleted: a **Safety copy**, a CSV, a file with a number added, or anything else
- [x] Nothing is deleted when the write of the automatic backup failed
- [x] A failure to delete a file does not undo the backup and shows nothing
- [x] Which files to delete is a pure function with unit tests

## Answer

`oldBackups` in the backup feature picks the files to delete by the date in the name. `writeAutomaticBackup` deletes them after the marks and the time are saved, so a failure there only reaches the console. `src/shared/desktop/backup-folder.ts` now writes, lists and deletes.

- **Permissions:** the page may delete only `money-tale-????-??-??.json` in `Documents/MoneyTale` and `Documents/MoneyTale-dev`, and may list only those two folders.
- **Checked with the real file plugin** on 2026-12-27, in a throwaway build with a temporary home folder and a small page in place of the app: the folder was listed and a dated file deleted, while a **Safety copy**, `notes.txt` and listing Documents were refused. The deletion was not run from the app itself in a Tauri window.
- **Known and left:** files dated in the future, from a wrong clock, count as the newest. With 30 of them, the file of today would be deleted.
