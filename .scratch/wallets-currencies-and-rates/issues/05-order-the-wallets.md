# 05: Put the wallets in my own order

**What to build:** I move the chosen wallet up or down in the list with a button, with Alt and the Up or Down arrow, or from the command palette. The order stays after a restart.

Spec: `../spec.md` (Database functions, Keyboard).

**Blocked by:** 02 (Add and edit wallets, and see their balances)

**Status:** resolved

- [x] Move up and Move down are in the wallet pane. Move up is off for the first wallet, Move down for the last
- [x] Alt + Up and Alt + Down move the chosen wallet, and it stays chosen and focused
- [x] The shortcut system supports Alt, so both moves are ordinary commands that the palette and Settings list with their keys
- [x] The Alt shortcuts do nothing while I type in a field
- [x] Moving swaps the wallet with its neighbour in the visible list, past any archived wallet between them, in one database transaction
- [x] The order is the same after a reload and in another tab
- [x] A new wallet still appears last
- [x] Tests on real SQLite cover moving, the two ends and an archived wallet in between
- [x] Unit tests cover matching and showing an Alt shortcut
- [x] `pnpm check` passes
