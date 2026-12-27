# 05: Delete a profile

**What to build:** on the **Profile choice**, "⋯" on a row offers Delete. A dialog asks to type the profile's name. Deleting closes the profile in every tab, removes its data from the device and its row from the list, and leaves the other profiles as they were.

Spec: `../spec.md` (Part 1: Rename and delete; The list of profiles; user stories 10, 46 to 51). Sketch: `../sketches.html`, F.

**Blocked by:** 03

**Status:** ready-for-agent

- [ ] Delete is reachable from a row's "⋯" by keyboard. If ticket 04 has not landed, this ticket adds the "⋯" button and its menu
- [ ] The dialog names the profile, says that everything in it is deleted from this device and cannot be brought back, and asks to type the name
- [ ] "Delete" stays disabled until the field reads exactly the name: other capitals or a part of the name do not enable it. Escape and "Cancel" delete nothing
- [ ] No password is asked, also for a profile that has one
- [ ] A tab that has the profile open shows the profile choice before the files are removed. The files can be removed while an idle tab still holds the profile, so the exit comes first and the removal is tried again until it succeeds
- [ ] The profile's three files are gone from the browser's storage, and its row from the list
- [ ] The focus moves to the next row, or to the one before when the last row was deleted
- [ ] The other profiles open with their data unchanged
- [ ] Deleting the last profile shows the new profile screen. A `money-tale.db` is not looked for again, so a deleted "Main" does not come back
- [ ] The rule for the typed confirmation is built test-first
- [ ] A story for the dialog (empty, a part typed, the exact name), and an end-to-end test: delete a profile that is open in a second tab, then see the other profile's wallet still there
