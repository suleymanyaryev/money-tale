# 06: Fix and delete in the batch grid

**What to build:** The batch grid works like a spreadsheet. From an empty quick line Up selects the last row; I move between cells with the arrows or `h` `j` `k` `l`, edit with Enter or `i`, retype with a digit, and every kept change is saved. A value the app cannot read stays in the cell, marked, and is not kept. I can add an empty row and fill it field by field. I delete a row with one key and undo it with one key, and the list on the left always agrees with the grid.

Spec: `../spec.md` (The batch; Database functions: Transactions; Keyboard). Rules: "Moving and editing" and "Saving" in `docs/planning/feature-scope.md`.

**Blocked by:** 03 (Items and suggestions), 05 (The list, by keyboard)

**Status:** ready-for-agent

- [ ] Grid movement is a pure function covering selected and editing states and every key of the spec's table
- [ ] Selected: arrows and `h` `j` `k` `l` move one cell; Enter or `i` edits; a digit or Backspace clears and retypes; other letters do nothing and never reach the section shortcuts; Esc goes to the quick line
- [ ] Editing: Enter keeps and selects the same field one row down (the quick line after the last row); Tab keeps and selects the next field; Esc cancels
- [ ] Cells for item, category and wallet offer the same suggestions and "Create …" rules as the quick line
- [ ] An unreadable value stays in its cell, marked with its reason, and is not stored; the row shows "not kept"
- [ ] Changing a transaction: a category of the other kind flips the sign; clearing the category sets "to finish" and a minus amount; "to finish" clears only with a category; a new wallet or date takes the rate valid then; a saved amount cannot be cleared
- [ ] "Empty row" adds a row marked "not saved" that is saved once it has an amount
- [ ] `d` deletes the selected row at once and `u` or the undo message brings it back; deleting in the list (`d`, `u`) works the same; both places always agree
- [ ] Restoring refuses, with a message, when its wallet, category or item is gone or archived since
- [ ] Choosing a grid row highlights the same transaction in the list
- [ ] Alt+C clears the batch; the transactions stay saved; changing the date does not clear it
- [ ] Tests on real SQLite cover the change rules, delete and restore; a page test covers ↑ into the grid, editing a cell, a refused cell, the empty row, and delete and undo in both places
