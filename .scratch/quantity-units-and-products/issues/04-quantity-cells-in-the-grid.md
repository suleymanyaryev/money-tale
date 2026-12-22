# 04: Qty, Unit, Size and Per unit cells

**What to build:** The grid gets four new cells between the item and the amount, as in variant B of the prototype: Qty, Unit, Size and Per unit. Each is selected and edited like every other cell. The Qty cell also takes the whole text of the quick line (`2 pack (40 item)`) and fills all three. The Per unit cell shows the amount divided by the quantity, and typing a price there stores the amount worked out.

"Repeat the last row" now leaves the quantity empty with the amount and note, keeps the unit and size, and puts the cursor in the Qty cell. The quantity can also be fixed from the details pane.

The Last column comes with ticket 11, and the compact widths with ticket 05; until then the grid may scroll sideways.

Spec: `../spec.md` (The grid: Qty, Unit, Size and Per unit cells, Stored, Repeat the last row; The list and the details; user stories 45 to 51, 55, 77). Look: variant B of the prototype.

**Blocked by:** 03

**Status:** ready-for-agent

- [ ] The grid's fields are item, qty, unit, size, per unit, amount, category, wallet, people, tags, event, note, More; the arrows, Tab and Enter walk the new cells like the old ones
- [ ] The Qty cell reads a number, and also the whole quantity text with or without `x`, filling unit and size; empty clears quantity, unit and size together
- [ ] The Unit cell reads one unit name with the unit suggestions and "Create unit …"; it is refused on a row with no quantity; empty clears the unit and the size; a change to a measure clears the size
- [ ] The Size cell reads a number and a unit, with unit suggestions for its second word; it is refused on a row whose unit is not a counted unit
- [ ] The Per unit cell shows the amount divided by the quantity and nothing on a row with no quantity; a price typed there stores the amount worked out; it is refused on a row with no quantity
- [ ] `*` is not accepted in the amount cell
- [ ] A later change of the quantity leaves the amount as it is
- [ ] A value a cell cannot read stays in the cell, marked with the reason, and is not kept
- [ ] An empty row filled field by field saves its quantity, unit and size; a unit with no quantity is dropped when the row is saved
- [ ] Repeat copies the unit and size, leaves quantity, amount and note empty, and puts the cursor in the Qty cell
- [ ] The details pane fixes the quantity, unit and size in its Quantity row, written as in the quick line without the `x`
- [ ] The batch grid has story cases for the new columns and a refused quantity
