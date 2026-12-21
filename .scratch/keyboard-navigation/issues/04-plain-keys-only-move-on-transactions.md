# 04: Plain keys only move, on Transactions

**What to build:** On the Transactions page a key pressed without the **Prefix** never changes data and never moves to another **Pane**, with two exceptions: Enter on a transaction moves into its details, and `h` in the details moves back to the list. Typing a word with the list, the grid or the details active changes nothing. Delete and undo move behind the prefix: `prefix d` deletes the chosen transaction or the selected batch row, by the active pane, and `prefix u` undoes on every page. The batch grid and the quick line stop at their edges. The hints on the page say what is now true.

Spec: `../spec.md` (Keys without the prefix, by pane; user stories 42 to 44, 47 to 58, 70; Testing Decisions 2).

**Blocked by:** 03 (Panes on Transactions)

**Status:** resolved

- [x] `prefix d` deletes the chosen transaction when the list or the details is active and the selected row when the batch grid is active; it does nothing in the quick line
- [x] `prefix u` undoes on every page when there is something to undo
- [x] Plain `d` and `u` do nothing in the list, the details and the batch grid
- [x] List: `j`, `k`, the arrows, `[`, `]` and Enter work as before; `l` and `→` no longer move into the details
- [x] Details: `j`, `k`, the arrows, Enter and `h` work as before; Esc and `n` on a field that is not being edited do nothing; `←` no longer moves to the list; editing a field is unchanged
- [x] Batch grid: Esc with no cell being edited does nothing; Enter or Tab on the last field of the last row keeps the edit and stays on that cell; Down stops at the last row
- [x] No key in the batch grid, Enter, Tab or Down, while editing a cell or not, moves the keyboard to the quick line (pane 3); only the prefix does
- [x] Quick line: Esc clears the text and does nothing on an empty line; Up on an empty line does nothing
- [x] Deleting the open transaction puts the keyboard in the list
- [x] The hint under the details and the hints under the quick line are rewritten; no hint names a key that no longer works
- [x] Page tests cover: a typed word with the list active changes nothing; each removed crossing; the edges; `prefix d` and `prefix u` by pane
- [x] The end-to-end tests that pressed plain `d`, `u`, `h`, `n` or Esc to cross press what this ticket defines

## Comments

Decisions the spec left open, taken in the build:

- `prefix d` from the list or the details moves the cursor to the next row in the list (or the one above at the end) before the row goes, as plain `d` did in the list. From the details the keyboard so lands in the list on that row, and the details show it. Deleting the only row leaves the keyboard on the list itself, not in the quick line, since the list is still there.
- `prefix d` in the batch grid selects the next row (or the one above); deleting the last row of the batch puts the keyboard on the date field, so it stays in pane 2. `Alt+C` with a cell selected does the same, where it went to the quick line before: no key in the grid moves to pane 3.
- `prefix d` is registered only when it would delete something by the active pane, as "Transaction: delete" (the list or the details) or "Batch: delete the row" (the grid), so the strip and the palette agree with it. To know the active pane the pane store now holds its number beside its id.
- `prefix u` is the shortcut of the Undo command that the undo message registers on every page while it has something to undo. The duplicate Undo command of Transactions and `undoLatest` are gone.
- Enter while editing a cell of the last row keeps the edit and stays on the cell, on any field, not only the last one: that was the other step into the quick line.
- The hints: under the details "j k field · Enter edits · Tab keeps and goes on · h list · prefix d delete"; under an empty quick line "Enter saves a line · prefix 1 the list · prefix 2 the batch". The prefix key cap under the details is in ink, as a muted cap longer than one letter fails the contrast check.
- Tab on the last field of the last row while not editing is left to ticket 05.
