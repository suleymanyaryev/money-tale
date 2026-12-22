# 11: The Last column

**What to build:** The grid becomes the price sheet of variant B. A read-only "Last" cell on every row, after Per unit, shows the last price per the row's unit before that line, and how today's price compares: ▲ and the percent when dearer, ▼ and the percent when cheaper, `=` when equal. The shop and date it comes from show under the grid while a cell of the row is selected, and on hover. The arrows and Tab pass over the cell.

An empty amount cell being edited offers the proposed amount as its first suggestion.

Spec: `../spec.md` (The grid: Last cell; The hint: In the grid; user stories 56, 56a to 56c, 72). Look: the grid of variant B of the prototype.

**Blocked by:** 04, 10

**Status:** ready-for-agent

- [ ] The Last column stands after Per unit, inside the same pair of hairlines as the quantity columns
- [ ] Each row's Last cell shows the hint's price for that row, worked out from the purchases before it, per the row's own unit
- [ ] The change is the row's price per unit against that price: ▲ and the percent in the danger colour, ▼ and the percent in the good colour, `=` when equal; it never relies on colour alone
- [ ] The cell is empty on a row with no quantity, with no item, or with nothing that compares
- [ ] The shop and date of the last price are the cell's title, and are written under the grid while a cell of that row is selected
- [ ] The arrows and Tab pass over the Last cell
- [ ] An empty amount cell being edited, on a row with a counted unit and a quantity, offers the proposed amount as its first suggestion; taking it writes the amount; nothing is saved untaken
- [ ] With the Last column the grid still has no horizontal scroll on the desktop layout when ticket 05 is done; otherwise this ticket leaves the widths to it
- [ ] The batch grid has story cases for a dearer row, a cheaper row and a row with nothing to compare
