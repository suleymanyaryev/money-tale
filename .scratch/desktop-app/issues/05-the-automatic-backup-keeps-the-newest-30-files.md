# 05: The automatic backup keeps the newest 30 files

**What to build:** the folder of the automatic backup does not grow without end. After each automatic backup, the newest 30 **Backup** files stay and older ones are deleted. Nothing else I keep in that folder is touched.

Spec: `../spec.md` (The automatic backup, "Keeping 30"; user stories 40, 41).

**Blocked by:** 04

**Status:** ready-for-agent

- [ ] After a successful automatic backup into a folder with 31 files named `money-tale-<date>.json`, the one with the oldest date in its name is gone and 30 remain
- [ ] With 30 or fewer such files, none is deleted
- [ ] "Newest" goes by the date in the name, not by when the file was last written
- [ ] A file whose whole name does not fit `money-tale-<date>.json` is never deleted: a **Safety copy**, a CSV, a file with a number added, or anything else
- [ ] Nothing is deleted when the write of the automatic backup failed
- [ ] A failure to delete a file does not undo the backup and shows nothing
- [ ] Which files to delete is a pure function with unit tests
