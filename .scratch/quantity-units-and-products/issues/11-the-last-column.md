# 11: The Last column

**What to build:** The grid becomes the price sheet of variant B. A read-only "Last" cell on every row, after Per unit, shows the last price per the row's unit before that line, and how today's price compares: ▲ and the percent when dearer, ▼ and the percent when cheaper, `=` when equal. The shop and date it comes from show under the grid while a cell of the row is selected, and on hover. The arrows and Tab pass over the cell.

An empty amount cell being edited offers the proposed amount as its first suggestion.

Spec: `../spec.md` (The grid: Last cell; The hint: In the grid; user stories 56, 56a to 56c, 72). Look: the grid of variant B of the prototype.

**Blocked by:** 04, 10

**Status:** resolved

- [x] The Last column stands after Per unit, inside the same pair of hairlines as the quantity columns
- [x] Each row's Last cell shows the hint's price for that row, worked out from the purchases before it, per the row's own unit
- [x] The change is the row's price per unit against that price: ▲ and the percent in the danger colour, ▼ and the percent in the good colour, `=` when equal; it never relies on colour alone
- [x] The cell is empty on a row with no quantity, with no item, or with nothing that compares
- [x] The shop and date of the last price are the cell's title, and are written under the grid while a cell of that row is selected
- [x] The arrows and Tab pass over the Last cell
- [x] An empty amount cell being edited, on a row with a counted unit and a quantity, offers the proposed amount as its first suggestion; taking it writes the amount; nothing is saved untaken
- [x] With the Last column the grid still has no horizontal scroll on the desktop layout when ticket 05 is done; otherwise this ticket leaves the widths to it
- [x] The batch grid has story cases for a dearer row, a cheaper row and a row with nothing to compare

## Comments

Two fixes to the hint of ticket 10:

- The proposed amount is rounded once, at the end, from the exact last price in whole numbers: 3 packs last bought for 10.00 propose 10.00 for 3 packs. It can so differ by a little from the shown price times the quantity.
- The `Tab 300.00` chip is always in view while Tab writes it: the muted text is cut first, then the typed text ends before the chip. The story "Last price beside a long text" said before that the chip leaves the field; it now says that it stays.

Choices where the spec is silent:

- The two prices are equal when they are written the same. A difference under half a percent is written `<1 %`.
- A money-in row shows the last price with no change, as it is no purchase.
- A row in `g` shows the price per kg as the hint does, so the unit is written after it (`9.20/kg`). The change is worked out in the same unit.
- The title and the line under the grid also have the price and the change (`9.20/kg ▲ 5 %, Ak gaya, 12 Dec`), because a narrow grid cuts the end of the cell. The line keeps its place when there is nothing to say.
- A row of a receipt that is not saved yet compares at the shop of the receipt.
- The Last cell is no grid field, so it cannot be selected, by a click either.
- No proposal is highlighted when the amount cell opens, so Enter, Shift+Tab, Esc and leaving the cell save nothing. Tab takes it, as do a click, and an arrow and Enter, which writes it for a second Enter to save, as with every suggestion.
