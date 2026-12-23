# 06: Select many and delete them

**What to build:** The user selects several transactions by keyboard or mouse, in a search or in a plain month, sees how many there are and their sum, and deletes them with one undo.

Spec: `../spec.md` (Selecting; The advanced search: the right pane; Database functions: Delete many; user stories 48 to 54, 62, 63).

**Blocked by:** 02 (The total, and transfers, fees and receipts among the matches)

**Status:** ready-for-agent

- [x] `x` toggles a row, and on a receipt's row all its listed lines; Shift with ↑ or ↓ extends; `prefix a` selects every match, also those not drawn, or every row of the month shown
- [x] Checkboxes show once anything is selected; Shift or Cmd with a click selects too
- [x] While anything is selected the right pane shows the number and the sum, Delete and "Clear selection"
- [x] Esc clears the selection first, and only then the search
- [x] A change of the filters, wallet or month clears the selection; a row that leaves the list leaves the selection
- [x] `prefix d` deletes the selection when there is one, otherwise it works as before
- [x] Deleting is one write: a transfer goes whole whichever row stands for it, a fee found alone takes its transfer with it, and a receipt goes with its last line
- [x] One undo puts back everything, with links and receipts, or nothing
- [x] Story: a selected row
