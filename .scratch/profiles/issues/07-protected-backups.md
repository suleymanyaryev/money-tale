# 07: Protected backups

**What to build:** the **Backup** and the **Safety copy** of a **Profile** with a password are **Protected backups**: unreadable without that password, and made with no question. Restoring one asks for its password. Any profile restores any backup, and a profile without a password still makes today's readable file.

Spec: `../spec.md` (Part 3, all of it; user stories 52 to 59). Product rules: "Backup, restore and CSV export" and "Profiles" in `docs/planning/feature-scope.md`.

**Blocked by:** 06

**Status:** resolved

- [x] In a profile with a password, "Back up now" downloads a file with today's usual name that asks nothing. Read as text it shows a format name of its own, a version, a salt and unreadable content, and no wallet name, note or table name
- [x] The safety copy that a restore downloads first is protected the same way in such a profile, and readable in a profile without a password
- [x] In a profile without a password, "Back up now" gives the same readable JSON as before this ticket
- [x] Choosing a protected file to restore, in Settings, from the command and on the first start screen, asks "Password of this backup" in the restore dialog before any summary
- [x] A wrong password shows "Wrong password", keeps the dialog open and changes nothing. A file changed by hand is refused the same way
- [x] The right password shows the usual summary, and the restore goes on as for a readable file, with every refusal of today still working on what was decrypted
- [x] The password is asked every time, also in the profile the file came from
- [x] A protected file restores into a profile without a password, and a readable file into a profile with one. Afterwards the data is protected, or not, as the profile it is now in
- [x] The CSV export is readable in every profile
- [x] The code that makes and reads the protected file is shared code beside the key code of ticket 06, built test-first: a round trip gives back the same text; a wrong password and a changed file are refused; a readable backup is recognised as not protected
- [x] A story for the restore dialog with the password question and with the wrong-password message
- [x] An end-to-end test: back up a profile with a password, read the file, create a profile without a password, restore the file there with a wrong and then the right password, and see the wallets

## Answer

- `src/shared/password/protected-backup.ts` makes and reads the file. Version 1 is JSON with `format: "money-tale-protected-backup"`, `version`, `salt`, `nonce` and `content`: the readable backup's text encrypted with AES-256-GCM under the key of `password-key.ts`, with a new 12 byte nonce every time, the tag at its end, in base64. `protected-backup-v1.sample.json`, made with Node from made-up data and a made-up password, pins the format. A file of a later version is refused as a newer readable backup is.
- The tab now keeps the profile's `salt` beside its key. A tab that no longer knows its profile downloads nothing.
- The restore dialog has the title "Protected backup", the field "Password of this backup" and the buttons "Cancel" and "Open". After the right password the keyboard is on "Cancel".
- The password form stops its submit at the dialog. The first start screen mounts the dialog inside its own form, so Enter would also have chosen the main currency.
- A change by hand to the salt, the nonce or the content reads as "Wrong password". One to the format name or the version is refused as a file that is no backup, is damaged or is from a newer app.
- Not tried: real Safari, which the spec leaves to the user.

