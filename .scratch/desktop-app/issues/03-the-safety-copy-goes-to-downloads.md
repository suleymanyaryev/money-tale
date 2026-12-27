# 03: The safety copy goes to Downloads

**What to build:** when I restore a **Backup** in the **Desktop app** while it holds data, the **Safety copy** is written into Downloads with no save window, and the app says where it is. It never replaces a file. If it cannot be written, the restore stops and nothing is changed.

Spec: `../spec.md` (Saving a file; user stories 24 to 32).

**Blocked by:** 02

**Status:** resolved

- [x] In the **Desktop app**, confirming a restore while the app holds data writes `money-tale-<today>-before-restore.json` into Downloads, and no save window opens
- [x] When Downloads already holds a file of that name, the new file gets a number added to its name and the old file is as it was
- [x] After such a restore the message is "Backup restored. The data from before is in Downloads."
- [x] A restore into an app with no wallets and no transactions writes no **Safety copy** and says "Backup restored."
- [x] When the **Safety copy** cannot be written, "Could not restore. Nothing was changed" shows and the data is as before
- [x] A **Backup** is chosen through the same file field as in the **Web app**, with no change
- [x] In the **Web app**, the **Safety copy** downloads and the message is "Backup restored." as today

## Answer

In the **Desktop app** the **Safety copy** goes through `writeToDownloads` in `src/shared/desktop`, which Tauri's file plugin serves. A taken name gets the first free number from 2: `money-tale-2026-12-20-before-restore-2.json`. The file is opened so that it can only be new, so a name taken in the last moment makes the restore stop instead of replacing that file. Without the save window, the app may only write names of a **Safety copy** in Downloads. The **Web app** downloads it as before.

- **Checked in a real Tauri window,** in a throwaway build of `writeToDownloads` with this permission file and a temporary home folder: a taken name got a number, the old file was as it was, and any other name in Downloads was refused.
- **Not checked yet:** a whole restore in the built app, with the real Downloads folder, where macOS may ask once for access. Ticket 08 has it.
- **The dialog before the restore** still says that the safety copy "is downloaded first", in both apps. No criterion asks for another text.
