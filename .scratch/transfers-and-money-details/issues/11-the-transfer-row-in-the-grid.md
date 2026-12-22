# 11: The transfer row in the grid

**What to build:** A transfer entered in the quick line joins the grid as one row, so I can check and fix it where I typed it. This is variant A of the prototype: the row keeps the grid's own columns, because a transfer is made of transactions.

Spec: `../spec.md` (The grid; The prototype; Settled with variant A, 2; user stories 51, 52, 66 and 69).

**Blocked by:** 10

**Status:** ready-for-agent

- [ ] After Enter on a transfer line the grid has one new row for it, standing for the two halves and the fee
- [ ] `Transfer` and `From → To` span the item cell and the empty quantity cells up to Last, so both wallets can be read; they cannot be edited
- [ ] Category, People and Event are empty; the keys pass over every cell that cannot be edited, as they pass over Last today
- [ ] Amount is the amount out and Wallet is the from wallet; Tags and Note are the transfer's; each is edited through the transfer's change function
- [ ] The More cell holds `> $to`, `= amount in` for an exchange, `fee:` and, when the day is not the one at the top, `date:`; a missing `fee:` removes the fee; anything else is refused with the reason
- [ ] The stored part writes the signed amount out and the signed amount in on two lines, each with its currency, and the fee after them
- [ ] A refused edit stays in the cell with the reason
- [ ] Delete on the row deletes the transfer, with the same message and undo as in the list; undo puts the row back in its place in the grid
- [ ] "Repeat the last row" does nothing on a transfer row; an empty row cannot become a transfer
- [ ] The grid still never scrolls sideways on the desktop layout, folded or not
- [ ] Stories: the batch grid with a same-currency transfer row, an exchange with a fee, and a refused More cell
