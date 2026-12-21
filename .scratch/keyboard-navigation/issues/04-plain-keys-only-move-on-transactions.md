# 04: Plain keys only move, on Transactions

**What to build:** On the Transactions page a key pressed without the **Prefix** never changes data and never moves to another **Pane**, with two exceptions: Enter on a transaction moves into its details, and `h` in the details moves back to the list. Typing a word with the list, the grid or the details active changes nothing. Delete and undo move behind the prefix: `prefix d` deletes the chosen transaction or the selected batch row, by the active pane, and `prefix u` undoes on every page. The batch grid and the quick line stop at their edges. The hints on the page say what is now true.

Spec: `../spec.md` (Keys without the prefix, by pane; user stories 42 to 44, 47 to 58, 70; Testing Decisions 2).

**Blocked by:** 03 (Panes on Transactions)

**Status:** ready-for-agent

- [ ] `prefix d` deletes the chosen transaction when the list or the details is active and the selected row when the batch grid is active; it does nothing in the quick line
- [ ] `prefix u` undoes on every page when there is something to undo
- [ ] Plain `d` and `u` do nothing in the list, the details and the batch grid
- [ ] List: `j`, `k`, the arrows, `[`, `]` and Enter work as before; `l` and `→` no longer move into the details
- [ ] Details: `j`, `k`, the arrows, Enter and `h` work as before; Esc and `n` on a field that is not being edited do nothing; `←` no longer moves to the list; editing a field is unchanged
- [ ] Batch grid: Esc with no cell being edited does nothing; Enter or Tab on the last field of the last row keeps the edit and stays on that cell; Down stops at the last row
- [ ] No key in the batch grid, Enter, Tab or Down, while editing a cell or not, moves the keyboard to the quick line (pane 3); only the prefix does
- [ ] Quick line: Esc clears the text and does nothing on an empty line; Up on an empty line does nothing
- [ ] Deleting the open transaction puts the keyboard in the list
- [ ] The hint under the details and the hints under the quick line are rewritten; no hint names a key that no longer works
- [ ] Page tests cover: a typed word with the list active changes nothing; each removed crossing; the edges; `prefix d` and `prefix u` by pane
- [ ] The end-to-end tests that pressed plain `d`, `u`, `h`, `n` or Esc to cross press what this ticket defines
