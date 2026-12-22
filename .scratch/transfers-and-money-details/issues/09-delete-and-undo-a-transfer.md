# 09: Delete and undo a transfer

**What to build:** Deleting a transfer deletes all of it: both halves and the fee. One undo brings all of it back. A half or a fee can never be changed, deleted or put on a receipt as if it were an ordinary transaction.

Spec: `../spec.md` (Database functions: transfers, Delete and Restore, and the refusals of the ordinary functions; user stories 63 to 66 and 68).

**Blocked by:** 08

**Status:** ready-for-agent

- [ ] Deleting a transfer removes the two halves, the fee and the halves' tag links in one write (a done-when line)
- [ ] The restore puts back exactly those rows and links, with their ids, rates and creation times
- [ ] The restore is refused, with the reason, when a wallet or a tag has gone or a wallet is archived since
- [ ] The delete key on the transfer's row in the list deletes it, whichever wallet filter is on, and shows one message "Transfer deleted." with Undo; the cursor moves to a neighbour row as for any row
- [ ] Undo brings the row back to its place in the day
- [ ] The ordinary change of a transaction is refused for a half and for a fee, for every field, with a reason that says a transfer has only a date, wallets, amounts, tags, a note and a fee
- [ ] The ordinary delete is refused for a half and for a fee
- [ ] "Add to the open receipt" is refused for a half and for a fee (a done-when line, with ticket 06)
- [ ] The wallets' balances after delete and after undo are what they were before and after the transfer
