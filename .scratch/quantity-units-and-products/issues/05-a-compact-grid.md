# 05: A compact grid that never scrolls sideways

**What to build:** With the new columns the grid is too wide. It is made compact, and on the desktop layout it never scrolls sideways. When the add pane is too narrow for every column, the Event and Note columns leave the grid and fold into the More cell, which shows and reads them as the quick line writes them (`^Ramadan_2026`, `; the note`). They come back as columns when there is room.

Spec: `../spec.md` (The grid: Width; user stories 56d, 56e).

**Blocked by:** 04

**Status:** ready-for-agent

- [ ] Cells have tighter padding; the number columns are only as wide as their numbers, unit and size as wide as a short word, and long names are cut with an ellipsis
- [ ] On the desktop layout the grid has no horizontal scroll bar at any pane width, with a receipt open (slip beside the grid) and without
- [ ] When the pane is too narrow for all columns, Event and Note are not columns, and the More cell shows the row's event and note with their markers beside what it holds today
- [ ] In that state the More cell reads `^event` and `; note`, so both can still be set, changed and cleared from the grid
- [ ] When there is room again, Event and Note are columns and the More cell is as it is today
- [ ] The fold follows the width of the add pane, not of the window
- [ ] Below the desktop layout the grid behaves as it does today
- [ ] The arrows and Tab walk only the columns that are shown
- [ ] The batch grid has a story at a narrow pane with Event and Note folded into More
