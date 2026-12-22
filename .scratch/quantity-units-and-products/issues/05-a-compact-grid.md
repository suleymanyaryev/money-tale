# 05: A compact grid that never scrolls sideways

**What to build:** With the new columns the grid is too wide. It is made compact, and on the desktop layout it never scrolls sideways. When the add pane is too narrow for every column, the Event and Note columns leave the grid and fold into the More cell, which shows and reads them as the quick line writes them (`^Ramadan_2026`, `; the note`). They come back as columns when there is room.

Spec: `../spec.md` (The grid: Width; user stories 56d, 56e).

**Blocked by:** 04

**Status:** resolved

- [x] Cells have tighter padding; the number columns are only as wide as their numbers, unit and size as wide as a short word, and long names are cut with an ellipsis
- [x] On the desktop layout the grid has no horizontal scroll bar at any pane width, with a receipt open (slip beside the grid) and without
- [x] When the pane is too narrow for all columns, Event and Note are not columns, and the More cell shows the row's event and note with their markers beside what it holds today
- [x] In that state the More cell reads `^event` and `; note`, so both can still be set, changed and cleared from the grid
- [x] When there is room again, Event and Note are columns and the More cell is as it is today
- [x] The fold follows the width of the add pane, not of the window
- [x] Below the desktop layout the grid behaves as it does today
- [x] The arrows and Tab walk only the columns that are shown
- [x] The batch grid has a story at a narrow pane with Event and Note folded into More

## Comments

- The fold is at 1024 px of the grid itself (the add pane, less the slip when a receipt is open), so that with the Last column of ticket 11 a name still has room for a few letters. A 1440 px window is folded, a 1920 px window is not, with a receipt open or without.
- A number column is as wide as its longest number, but never more than its share of the grid. Only so can no amount, however large, make the grid scroll; a longer number is cut with an ellipsis and the cell's title has it whole.
- With a receipt open in a window of 1024 px the slip leaves the grid 240 px. It does not scroll, but the cells show only a letter or two. A readable grid there needs another place for the slip, which this ticket does not decide.
- A cell's editor is at least 10rem wide and lies over the cells beside it, as the Qty cell's did, because the columns are narrower than what is typed.
- When the grid folds while an event or note is selected, the selection goes to More, and what was being typed is kept first. A refused event or note then shows only "not kept" on its row until there is room again; keeping the More cell clears it.
- The keys walk the list of shown columns, by their index in `gridFields`, so a selected cell keeps its field when the grid folds.
