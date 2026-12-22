# 09: Delete and undo a transfer

**What to build:** Deleting a transfer deletes all of it: both halves and the fee. One undo brings all of it back. A half or a fee can never be changed, deleted or put on a receipt as if it were an ordinary transaction.

Spec: `../spec.md` (Database functions: transfers, Delete and Restore, and the refusals of the ordinary functions; user stories 63 to 66 and 68).

**Blocked by:** 08

**Status:** resolved

- [x] Deleting a transfer removes the two halves, the fee and the halves' tag links in one write (a done-when line)
- [x] The restore puts back exactly those rows and links, with their ids, rates and creation times
- [x] The restore is refused, with the reason, when a wallet or a tag has gone or a wallet is archived since
- [x] The delete key on the transfer's row in the list deletes it, whichever wallet filter is on, and shows one message "Transfer deleted." with Undo; the cursor moves to a neighbour row as for any row
- [x] Undo brings the row back to its place in the day
- [x] The ordinary change of a transaction is refused for a half and for a fee, for every field, with a reason that says a transfer has only a date, wallets, amounts, tags, a note and a fee
- [x] The ordinary delete is refused for a half and for a fee
- [x] "Add to the open receipt" is refused for a half and for a fee (a done-when line, with ticket 06)
- [x] The wallets' balances after delete and after undo are what they were before and after the transfer

## Comments

- `deleteTransfer(transferId)` returns the stored rows and tag links, and `restoreTransfer` takes that value. A transfer that has gone is refused with "The transfer no longer exists."
- `transferIdOf(transactionId)` reads the `transfer_id` of a row, and is missing for an ordinary one. The delete key asks the database and not the rows on the screen, because a quick `j`, then delete, can come before the live query of the chosen row has caught up.
- `deleteWithUndo` serves the list and the grid, so delete in the grid already deletes a whole transfer when its row's id is that of a half. It takes only the id it is given out of the batch and puts that one back. If ticket 11 keeps the id of the out half in the batch, a transfer deleted from the list of the to wallet has another id, and the row in the grid needs its own handling.
- "Transaction: add to the open receipt" is not offered for a transfer, as the commands offer only what can happen. The database refuses it too, for a half and for a fee.
- `changeTransaction` holds the refusal and `updateTransaction` does not: its other callers work on lines of a receipt, which are never part of a transfer.
