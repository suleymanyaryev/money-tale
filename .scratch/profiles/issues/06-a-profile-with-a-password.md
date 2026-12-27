# 06: A profile with a password

**What to build:** a new **Profile** can be protected with a password. Its data is then encrypted on the device at all times. Choosing it asks for the password in its row; a wrong one opens nothing. A refresh stays in, and after **Exit** the password is asked again.

Spec: `../spec.md` (Part 2, all of it; user stories 4, 16 to 21, 25 to 30, 39, 60). Sketches: `../sketches.html`, A and E. Reasons: `docs/adr/0006-a-profile-is-its-own-file-and-the-app-stretches-the-password.md`.

**Blocked by:** 03

**Status:** resolved

- [x] The new profile screen has the box "Protect with a password". Ticking it shows "Password", "Password again" and the warning that a forgotten password loses the data, before anything is created
- [x] Two passwords that differ show "The passwords differ" under the second field. A ticked box with empty fields shows "Type a password, or untick the box". Neither creates a profile. A password of one character is accepted
- [x] The key is made as the spec says: PBKDF2 with SHA-256, 600,000 rounds, a random salt of 16 bytes per profile, 256 bits. The list keeps the salt, a version and the check value, and never the password or the key
- [x] The code that stretches and checks is shared code, built test-first: the same password and salt give the same key, another salt another key, and the check value accepts the right password and refuses a wrong one
- [x] The database of such a profile is opened with the key. `money-tale.db` and every profile without a password are opened without one
- [x] With the profile open and a wallet "Secret wallet" and a note "secret note" entered, the profile's file read from the browser's storage holds neither text nor the SQLite header
- [x] A row with a password shows a lock. Enter on it opens a password field in the row with the focus in it; Escape closes it
- [x] A wrong password shows "Wrong password. Nothing was opened." under the field, which keeps the focus with its text selected. The database is not opened. There is no limit on tries
- [x] The right password reloads into the profile. A refresh stays in it with no question
- [x] After "Exit", and in a new tab, the password is asked again
- [x] A second tab opens the same profile with the password and shows the first tab's changes
- [x] The encrypted SQLite build is in the offline cache: with the network off in the built app, a profile with a password is created and opened
- [x] The password fields are ordinary password fields; nothing tries to stop the browser from offering to save
- [x] Stories: the new profile screen with the box ticked and each message; the profile choice with the password asked and with the wrong-password message
- [x] End-to-end tests in Chrome and WebKit for the unreadable file, the wrong password, the refresh, and the password after "Exit"

## Answer

- `src/shared/password/password-key.ts` makes and checks the key: PBKDF2 as the spec says, over the UTF-8 of the password's NFC form, untrimmed. Key, salt and check value are lowercase hex, and the hex key is what the database is opened with. Its test holds values computed with Node. Protected backups (07) can use it; nothing encrypts yet.
- The tab keeps the key in `sessionStorage` beside its open profile. `database.ts` passes it as `encryptionKey`.
- The list keeps a `stamp` per profile that each exit replaces, and a tab keeps the stamp it opened with. A tab that missed the message, as the browser discarded it, then has no open profile: it drops what it kept and starts on the profile choice. `tellTabsToExit` does this, so a delete does too.
- Exit and the rename rules are otherwise unchanged. `checkProfileName` holds the rules of a name, which the new profile form and the rename share.
- Not tried: real Safari, which the spec leaves to the user.

