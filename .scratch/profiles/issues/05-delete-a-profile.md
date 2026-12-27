# 05: Delete a profile

**What to build:** on the **Profile choice**, "⋯" on a row offers Delete. A dialog asks to type the profile's name. Deleting closes the profile in every tab, removes its data from the device and its row from the list, and leaves the other profiles as they were.

Spec: `../spec.md` (Part 1: Rename and delete; The list of profiles; user stories 10, 46 to 51). Sketch: `../sketches.html`, F.

**Blocked by:** 03

**Status:** resolved

- [x] Delete is reachable from a row's "⋯" by keyboard. If ticket 04 has not landed, this ticket adds the "⋯" button and its menu
- [x] The dialog names the profile, says that everything in it is deleted from this device and cannot be brought back, and asks to type the name
- [x] "Delete" stays disabled until the field reads exactly the name: other capitals or a part of the name do not enable it. Escape and "Cancel" delete nothing
- [x] No password is asked, also for a profile that has one
- [x] A tab that has the profile open shows the profile choice before the files are removed. The files can be removed while an idle tab still holds the profile, so the exit comes first and the removal is tried again until it succeeds
- [x] The profile's three files are gone from the browser's storage, and its row from the list
- [x] The focus moves to the next row, or to the one before when the last row was deleted
- [x] The other profiles open with their data unchanged
- [x] Deleting the last profile shows the new profile screen. A `money-tale.db` is not looked for again, so a deleted "Main" does not come back
- [x] The rule for the typed confirmation is built test-first
- [x] A story for the dialog (empty, a part typed, the exact name), and an end-to-end test: delete a profile that is open in a second tab, then see the other profile's wallet still there

## Answer

"Delete…" in a row's "⋯" menu (the menu is ticket 04's) opens `components/delete-profile-dialog.tsx`. `utils/delete-profile.ts` tells every tab to exit, removes `<file>`, `<file>-journal` and `<file>-wal` (`src/db/profile-files.ts`), then the row.

A removal that succeeds does not say that every tab has left, and in WebKit an idle connection that writes to a removed file makes it again. So each tab with a profile open holds a shared Web Lock of it (`utils/profile-lock.ts`, taken in `main.tsx` before the app loads), and the files are removed only under the exclusive one. A tab that opens the profile meanwhile waits, and then finds it gone.

A tab that has not left after 10 seconds: nothing is removed, the row stays, and the dialog says "“<name>” was not fully deleted. It may still be open in another tab. Close that tab and try again." The same message covers a removal that fails after some files have gone.

A tab still running the version from before profiles has only `money-tale.db`, hears no exit and holds no lock. Before that file is removed, `null` is posted on the old restore channel, on which such a tab reloads into the profile choice, and the removal waits 2 seconds. Whether it has gone cannot be asked.

A profile with a password is deleted the same way: the menu closes the field that asks for it, and the tab that had it open drops its key as it leaves.
