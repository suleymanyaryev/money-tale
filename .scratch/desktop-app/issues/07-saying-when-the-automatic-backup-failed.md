# 07: Saying when the automatic backup failed

**What to build:** when the folder of the automatic backup is gone or cannot be written, the **Desktop app** tells me, once per start, which folder it could not write. It tries again on the next run, and the reminder comes back by its own rule if this goes on.

Spec: `../spec.md` (The automatic backup, "Failure"; user stories 49, 50, 52).

**Blocked by:** 04

**Status:** resolved

- [x] When an automatic backup fails, a message says that the automatic backup failed and names the folder
- [x] A second failure in the same run of the app shows no second message. After quitting and reopening, the first failure shows it again
- [x] After a failure the next change starts the wait again and the write is tried again; when it then succeeds, the settings show the new time
- [x] A failed write on closing does not keep the window from closing
- [x] With changes since the last backup and failures for longer than the reminder days, the reminder shows, by the rule that exists today
- [x] The message is shown the way the app shows its other messages, and does not take the place of an Undo that is showing

## Answer

`AutomaticBackupFailure` in the backup feature says "The automatic backup failed. Could not write to Documents/MoneyTale." with a "Close" button. The app shell mounts it in the message stack, in a box of its own, so an Undo that is showing stays.

- **Once per start:** the first folder that failed is kept in memory until the app is quit. A later failure or success changes nothing in the message.
- **No timeout:** the backup runs when nobody is at the app, so the message stays until it is closed.
- **Only a failed write shows it.** A database error still goes to the console, as the message would name the wrong cause.
- **Checked in Chrome** with Tauri replaced, at desktop width in light and dark and at phone width in light. "Quit and reopen" is a reset of the store in the tests.
- **Not checked yet:** a missing folder in the built app. Ticket 08 has it.
- **Known and left:** when only the write on closing fails, the window goes before the message can be read. The next start tries again after ten minutes and says it then.
