# 07: Protected backups

**What to build:** the **Backup** and the **Safety copy** of a **Profile** with a password are **Protected backups**: unreadable without that password, and made with no question. Restoring one asks for its password. Any profile restores any backup, and a profile without a password still makes today's readable file.

Spec: `../spec.md` (Part 3, all of it; user stories 52 to 59). Product rules: "Backup, restore and CSV export" and "Profiles" in `docs/planning/feature-scope.md`.

**Blocked by:** 06

**Status:** ready-for-agent

- [ ] In a profile with a password, "Back up now" downloads a file with today's usual name that asks nothing. Read as text it shows a format name of its own, a version, a salt and unreadable content, and no wallet name, note or table name
- [ ] The safety copy that a restore downloads first is protected the same way in such a profile, and readable in a profile without a password
- [ ] In a profile without a password, "Back up now" gives the same readable JSON as before this ticket
- [ ] Choosing a protected file to restore, in Settings, from the command and on the first start screen, asks "Password of this backup" in the restore dialog before any summary
- [ ] A wrong password shows "Wrong password", keeps the dialog open and changes nothing. A file changed by hand is refused the same way
- [ ] The right password shows the usual summary, and the restore goes on as for a readable file, with every refusal of today still working on what was decrypted
- [ ] The password is asked every time, also in the profile the file came from
- [ ] A protected file restores into a profile without a password, and a readable file into a profile with one. Afterwards the data is protected, or not, as the profile it is now in
- [ ] The CSV export is readable in every profile
- [ ] The code that makes and reads the protected file is shared code beside the key code of ticket 06, built test-first: a round trip gives back the same text; a wrong password and a changed file are refused; a readable backup is recognised as not protected
- [ ] A story for the restore dialog with the password question and with the wrong-password message
- [ ] An end-to-end test: back up a profile with a password, read the file, create a profile without a password, restore the file there with a wrong and then the right password, and see the wallets
