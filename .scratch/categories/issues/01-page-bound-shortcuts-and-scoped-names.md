# 01: Page-bound shortcuts and a scoped name check

**What to build:** Two small changes to shared code, before the categories feature needs them. A keyboard command can say on which page its shortcut works, so that `n` can start a new wallet on the Wallets page and a new category on the Categories page. The palette and the Settings list still show every command. The check that a name is used once can look at only some rows of a table, such as the categories under one parent, still ignoring case in every alphabet. Nothing changes for the user yet: wallets behave exactly as before.

Spec: `../spec.md` (Keyboard, Database functions).

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] A shortcut bound to a page runs only on that page, and two commands can share a key on different pages
- [x] Off its page, the key does nothing and is not swallowed
- [x] The palette and Settings still list both commands with their shortcut
- [x] The new wallet command uses this, and `n` on the Wallets page works as before
- [x] The unique-name check accepts a limit to some rows; without one it behaves as today
- [x] Tests cover both: the shortcut tests for the page rule, real SQLite for the limited check (same name allowed outside the limit, refused inside it, with different case and in Cyrillic)
