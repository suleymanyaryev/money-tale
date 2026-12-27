# 03: The safety copy goes to Downloads

**What to build:** when I restore a **Backup** in the **Desktop app** while it holds data, the **Safety copy** is written into Downloads with no save window, and the app says where it is. It never replaces a file. If it cannot be written, the restore stops and nothing is changed.

Spec: `../spec.md` (Saving a file; user stories 24 to 32).

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] In the **Desktop app**, confirming a restore while the app holds data writes `money-tale-<today>-before-restore.json` into Downloads, and no save window opens
- [ ] When Downloads already holds a file of that name, the new file gets a number added to its name and the old file is as it was
- [ ] After such a restore the message is "Backup restored. The data from before is in Downloads."
- [ ] A restore into an app with no wallets and no transactions writes no **Safety copy** and says "Backup restored."
- [ ] When the **Safety copy** cannot be written, "Could not restore. Nothing was changed" shows and the data is as before
- [ ] A **Backup** is chosen through the same file field as in the **Web app**, with no change
- [ ] A **Backup** made in the **Web app** restores in the built **Desktop app**, and one saved from the **Desktop app** restores in the **Web app**, each checked once by hand
- [ ] In the **Web app**, the **Safety copy** downloads and the message is "Backup restored." as today
