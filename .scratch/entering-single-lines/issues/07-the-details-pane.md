# 07: The details pane

**What to build:** Choosing a transaction in the list shows its details in the pane, in the look of variant C: a title line with its date, wallet and signed amount, a table of field, value and what is stored, and the transaction written back as a quick line. I can fix any field of an older transaction by keyboard, with the same editors as a grid cell, and delete it with undo.

Spec: `../spec.md` (Screen: the details pane; Keyboard). The look is variant C's details pane on `prototype/entering-single-lines`; its code is not to be copied.

**Blocked by:** 06 (Fix and delete in the batch grid)

**Status:** ready-for-agent

- [ ] The title line shows "Transaction", its date and wallet, and the signed amount with currency
- [ ] The table has the columns Field, Value and Stored as, with rows Item, Category, Amount, Wallet, Date, Note, To finish; "Stored as" uses words (kind, signed amount with currency, currency and rate, date, to finish yes or no), never ids
- [ ] "As a quick line" writes the transaction in the shorthand; a pure test shows the reader reads it back to the same fields
- [ ] ↑ ↓ and `j` `k` move between fields; Enter edits with the grid's editors and suggestions; Enter or Tab keeps, Esc cancels; Enter on "to finish" switches it
- [ ] Esc goes back to the add pane, `h` or ← to the list, Enter, `l` or → from the list into the pane
- [ ] `d` deletes with undo; the list and the batch agree
- [ ] A page test covers editing a field, a refused value, Esc and delete; stories cover the pane in both themes
