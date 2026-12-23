# 05: The backup offer on leaving the entering place

**What to build:** when the user closes the add pane or goes to another page after adding or changing rows in the add pane, the app offers "Back up now" in its message bar, if the last backup is older than a day or there is none. It never blocks and shows once per visit.

Spec: `../spec.md` (The reminder and the offer; user stories 29, 30).

**Blocked by:** 02 (the backup and the time of the last one)

**Status:** ready-for-agent

- [x] A pure rule, with the clock passed in, says whether the offer is due: rows were added or changed in this visit, and the last backup is older than a day or missing
- [x] Only rows added or changed in the add pane count. Edits in the details pane do not
- [x] Leaving is closing the add pane or going to another page
- [x] The offer shows in the app's one message bar with "Back up now" as its action, in the place of an Undo message that still shows
- [x] It shows once per visit, and not at all when nothing was added or changed
- [x] "Back up now" on it makes the backup
- [x] The transactions feature reaches the backup feature only through its `index.ts`
