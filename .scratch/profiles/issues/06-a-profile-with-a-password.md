# 06: A profile with a password

**What to build:** a new **Profile** can be protected with a password. Its data is then encrypted on the device at all times. Choosing it asks for the password in its row; a wrong one opens nothing. A refresh stays in, and after **Exit** the password is asked again.

Spec: `../spec.md` (Part 2, all of it; user stories 4, 16 to 21, 25 to 30, 39, 60). Sketches: `../sketches.html`, A and E. Reasons: `docs/adr/0006-a-profile-is-its-own-file-and-the-app-stretches-the-password.md`.

**Blocked by:** 03

**Status:** ready-for-agent

- [ ] The new profile screen has the box "Protect with a password". Ticking it shows "Password", "Password again" and the warning that a forgotten password loses the data, before anything is created
- [ ] Two passwords that differ show "The passwords differ" under the second field. A ticked box with empty fields shows "Type a password, or untick the box". Neither creates a profile. A password of one character is accepted
- [ ] The key is made as the spec says: PBKDF2 with SHA-256, 600,000 rounds, a random salt of 16 bytes per profile, 256 bits. The list keeps the salt, a version and the check value, and never the password or the key
- [ ] The code that stretches and checks is shared code, built test-first: the same password and salt give the same key, another salt another key, and the check value accepts the right password and refuses a wrong one
- [ ] The database of such a profile is opened with the key. `money-tale.db` and every profile without a password are opened without one
- [ ] With the profile open and a wallet "Secret wallet" and a note "secret note" entered, the profile's file read from the browser's storage holds neither text nor the SQLite header
- [ ] A row with a password shows a lock. Enter on it opens a password field in the row with the focus in it; Escape closes it
- [ ] A wrong password shows "Wrong password. Nothing was opened." under the field, which keeps the focus with its text selected. The database is not opened. There is no limit on tries
- [ ] The right password reloads into the profile. A refresh stays in it with no question
- [ ] After "Exit", and in a new tab, the password is asked again
- [ ] A second tab opens the same profile with the password and shows the first tab's changes
- [ ] The encrypted SQLite build is in the offline cache: with the network off in the built app, a profile with a password is created and opened
- [ ] The password fields are ordinary password fields; nothing tries to stop the browser from offering to save
- [ ] Stories: the new profile screen with the box ticked and each message; the profile choice with the password asked and with the wrong-password message
- [ ] End-to-end tests in Chrome and WebKit for the unreadable file, the wrong password, the refresh, and the password after "Exit"
