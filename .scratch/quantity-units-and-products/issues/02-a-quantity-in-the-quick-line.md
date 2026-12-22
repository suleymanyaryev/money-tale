# 02: A quantity in the quick line

**What to build:** A line can say how much was bought. `x2` records a quantity, `x1.21 kg` a quantity with a **Unit**, and `x2 pack (40 item)` a quantity, a unit and the **Size** of one unit. The quantity is stored on the transaction in whole thousandths and shown in "Reads as", in the details, in the day card and when a saved transaction is written back as a quick line.

The six measures (`kg`, `g`, `l`, `ml`, `m`, `m2`) exist in every database, new or old. Counted units are made with "Create unit …" in the suggestions for the word after a quantity and inside the brackets of a size. A quantity typed with no unit takes the unit last used with the line's **Item**.

The grid does not get its quantity cells here (ticket 04). Until then a saved row keeps its quantity when another cell is fixed.

Spec: `../spec.md` (Tables; Measures and quantities; What a transaction may hold; Database functions: Units (add only), Transactions; The quick-line reader: Quantity piece, Filling, Sources, The name being typed, The draft, Writing back; The list and the details; user stories 1 to 22, 76, 78, 79, 101, 102).

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] The `units` table and the `quantity`, `unit_id`, `size_quantity` and `size_unit_id` columns of `transactions` exist as the milestone lists them, and are in the released list of the schema test
- [ ] A new migration inserts the six measures with fixed ids equal to their names, on an empty database and on one at the previous version
- [ ] A shared pure module holds the measures with their kinds and factors, and reads and writes a quantity as whole thousandths without multiplying a decimal number; it is built test-first
- [ ] `x2`, `x1.21 kg`, `x1.21kg`, `x2 pack (40 item)` and `x1 bottle (20 l)` read as the feature scope says, with `.` or `,` as the decimal mark, anywhere on the line
- [ ] Marked as unreadable with a reason: a fourth decimal, a zero quantity, a second quantity, a size with no unit, a size on a measure, a size with no unit of its own, and a word after a quantity that is no unit and is not the last word being typed
- [ ] A number with no `x` is never a quantity; `x2 pack (40 item)` alone gives quantity 2, unit pack, size 40 item (a done-when line), and no draft because there is no amount
- [ ] The database refuses, in the write transaction: a zero quantity, a unit with no quantity, a size on a measure, half a size, and unknown unit ids
- [ ] The word after a quantity and the word inside a size bracket get unit suggestions, measures and counted units together, matched without regard to capitals, with "Create unit …"
- [ ] A unit name is one word and unique without regard to capitals; creating one that exists is refused
- [ ] A quantity with no unit takes the unit of the item's newest transaction that has one, and "Reads as" says where it came from; with no typed quantity no unit is stored
- [ ] A quantity works on a line with no item and on a receipt line
- [ ] "Reads as" shows the quantity, unit and size; the details pane shows a Quantity row and a read-only Price per unit; the day card row shows the quantity after the item
- [ ] Writing a saved transaction back as a quick line gives `x`, the quantity, the unit and the size, and reads again to the same fields
- [ ] Fixing any cell of a saved row, deleting it and restoring it keep its quantity, unit and size
- [ ] Transactions from before this ticket open unchanged
