# 06: Archive, delete and undo

**What to build:** I archive a wallet I no longer use, find it in a folded section of the list, and bring it back. I delete a wallet or a **Rate** made by mistake. Nothing asks for confirmation; a message with Undo follows each of these at once.

Spec: `../spec.md` (Screens, Database functions, Where the code lives).

**Blocked by:** 02 (Add and edit wallets, and see their balances), 03 (Keep my own rates in Settings)

**Status:** ready-for-agent

- [ ] Archiving a wallet with a balance other than zero is refused with the reason, in the database code too
- [ ] An archived wallet leaves the list and the total, and is in the folded section with its count
- [ ] An archived wallet cannot be edited. It offers Bring back, and returns to its old place in the list
- [ ] Its name still counts as used
- [ ] Deleting a wallet removes it at once, and Undo puts the same row back with its id, position and times
- [ ] Each rate in a currency's list can be deleted, and Undo puts it back
- [ ] Deleting the last rate unlocks the main currency
- [ ] Undoing an archive brings the wallet back
- [ ] When an undo is refused, for example because the name is used again, the message says so
- [ ] One shared message shows the latest action only, goes away after a few seconds, and is read out by a screen reader. Undo can be reached by keyboard
- [ ] Archive, Bring back and Delete of the chosen wallet are in the command palette
- [ ] Tests on real SQLite cover the refusal, archiving and bringing back, and deleting and undoing for wallets and rates
- [ ] The undo message has stories, and the wallet pane has one for an archived wallet
- [ ] `pnpm check` passes

The rule "only a wallet with no transactions can be deleted" arrives in milestone 4 with the transactions table.
