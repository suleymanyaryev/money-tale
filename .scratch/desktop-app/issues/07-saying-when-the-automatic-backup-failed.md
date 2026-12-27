# 07: Saying when the automatic backup failed

**What to build:** when the folder of the automatic backup is gone or cannot be written, the **Desktop app** tells me, once per start, which folder it could not write. It tries again on the next run, and the reminder comes back by its own rule if this goes on.

Spec: `../spec.md` (The automatic backup, "Failure"; user stories 49, 50, 52).

**Blocked by:** 04

**Status:** ready-for-agent

- [ ] When an automatic backup fails, a message says that the automatic backup failed and names the folder
- [ ] A second failure in the same run of the app shows no second message. After quitting and reopening, the first failure shows it again
- [ ] After a failure the next change starts the wait again and the write is tried again; when it then succeeds, the settings show the new time
- [ ] A failed write on closing does not keep the window from closing
- [ ] With changes since the last backup and failures for longer than the reminder days, the reminder shows, by the rule that exists today
- [ ] The message is shown the way the app shows its other messages, and does not take the place of an Undo that is showing
