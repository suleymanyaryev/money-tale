# 11: The transfer row in the grid

**What to build:** A transfer entered in the quick line joins the grid as one row, so I can check and fix it where I typed it. This is variant A of the prototype: the row keeps the grid's own columns, because a transfer is made of transactions.

Spec: `../spec.md` (The grid; The prototype; Settled with variant A, 2; user stories 51, 52, 66 and 69).

**Blocked by:** 10

**Status:** resolved

- [x] After Enter on a transfer line the grid has one new row for it, standing for the two halves and the fee
- [x] `Transfer` and `From → To` span the item cell and the empty quantity cells up to Last, so both wallets can be read; they cannot be edited
- [x] Category, People and Event are empty; the keys pass over every cell that cannot be edited, as they pass over Last today
- [x] Amount is the amount out and Wallet is the from wallet; Tags and Note are the transfer's; each is edited through the transfer's change function
- [x] The More cell holds `> $to`, `= amount in` for an exchange, `fee:` and, when the day is not the one at the top, `date:`; a missing `fee:` removes the fee; anything else is refused with the reason
- [x] The stored part writes the signed amount out and the signed amount in on two lines, each with its currency, and the fee after them
- [x] A refused edit stays in the cell with the reason
- [x] Delete on the row deletes the transfer, with the same message and undo as in the list; undo puts the row back in its place in the grid
- [x] "Repeat the last row" does nothing on a transfer row; an empty row cannot become a transfer
- [x] The grid still never scrolls sideways on the desktop layout, folded or not
- [x] Stories: the batch grid with a same-currency transfer row, an exchange with a fee, and a refused More cell

## Comments

Choices where the spec is silent:

- Up, down and Enter keep their column, so in the column of a cell that a transfer does not have they go past its row to the next one that has it. With no such row they stay. In the columns it has (Amount, Wallet, Tags, Note, More) they stop on it.
- When the row beside a transfer is deleted in a column it does not have, the selection goes to the transfer's next cell to the right.
- More is read piece by piece as the quick line reads it, in any order. It needs `> $to`, and `=` for an exchange. A missing `date:` keeps the day, as in an ordinary row. In a folded grid it holds the note too. It suggests no names.
- More takes the archived wallet a transfer already has, and no other archived one.
- The fee stands on a third line under the two amounts, so a row with a fee is a little higher.
- "This batch" counts a transfer as one line. Of its amounts only the fee counts as out, as in the totals of all wallets.
- The offer of a rate now comes only when an amount really changes, in the details too. More holds the amount in, so an edit of its fee alone makes no offer.
- A value kept in More clears what the details had refused for the same field, and the other way round.
- "Repeat the last row" is not offered while the last row is a transfer.

Known limit: a transfer is in the batch as its out half. In the list of the to wallet alone, its row is not marked as the new one or as the one selected in the grid.
