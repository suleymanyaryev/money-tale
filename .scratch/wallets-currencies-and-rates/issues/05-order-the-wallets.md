# 05: Put the wallets in my own order

**What to build:** I move the chosen wallet up or down in the list with a button, with Alt and the Up or Down arrow, or from the command palette. The order stays after a restart.

Spec: `../spec.md` (Database functions, Keyboard).

**Blocked by:** 02 (Add and edit wallets, and see their balances)

**Status:** ready-for-agent

- [ ] Move up and Move down are in the wallet pane. Move up is off for the first wallet, Move down for the last
- [ ] Alt + Up and Alt + Down move the chosen wallet, and it stays chosen and focused
- [ ] The shortcut system supports Alt, so both moves are ordinary commands that the palette and Settings list with their keys
- [ ] The Alt shortcuts do nothing while I type in a field
- [ ] Moving swaps the wallet with its neighbour in the visible list, past any archived wallet between them, in one database transaction
- [ ] The order is the same after a reload and in another tab
- [ ] A new wallet still appears last
- [ ] Tests on real SQLite cover moving, the two ends and an archived wallet in between
- [ ] Unit tests cover matching and showing an Alt shortcut
- [ ] `pnpm check` passes
