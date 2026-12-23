# 03: The debt row in the grid

**What to build:** A **Debt transaction** entered in the quick line joins the grid as one row in the existing columns, where it can be checked and fixed cell by cell without ever losing its sign or its one person.

Spec: `../spec.md` (The grid; Database functions: transactions, "Changing a debt transaction"; choice 13; Settled with variant B, 10; user stories 24 to 28 and 34). The look is the grid row of the prototype (branch `prototype/m09-debts`).

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] The row's Category cell shows Debt and cannot be edited
- [ ] The item, quantity, Per unit, Last and Event cells are empty and passed over by the keys, as on a transfer row
- [ ] The Amount cell shows and reads the amount with its sign; an amount with no sign is refused in the cell with the reason; a changed sign changes the direction
- [ ] The People cell holds exactly one person; another person is accepted, none or two are refused in the cell with the reason
- [ ] Wallet, Tags and Note work as on any row
- [ ] The More cell reads and writes only `orig:` and `date:`; any other word is refused with the reason
- [ ] The stored part shows the signed amount with its currency
- [ ] "Repeat the last row" does nothing on a debt row
- [ ] Debt is refused in the Category cell of an empty row and of an ordinary row, with a hint to type the line
- [ ] Delete on the row deletes the debt transaction, and undo brings it back
- [ ] Stories: the batch grid with a debt row, and with a refused amount that has no sign
