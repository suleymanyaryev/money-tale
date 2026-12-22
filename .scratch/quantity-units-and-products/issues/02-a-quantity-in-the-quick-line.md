# 02: A quantity in the quick line

**What to build:** A line can say how much was bought. `x2` records a quantity, `x1.21 kg` a quantity with a **Unit**, and `x2 pack (40 item)` a quantity, a unit and the **Size** of one unit. The quantity is stored on the transaction in whole thousandths and shown in "Reads as", in the details, in the day card and when a saved transaction is written back as a quick line.

The six measures (`kg`, `g`, `l`, `ml`, `m`, `m2`) exist in every database, new or old. Counted units are made with "Create unit …" in the suggestions for the word after a quantity and inside the brackets of a size. A quantity typed with no unit takes the unit last used with the line's **Item**.

The grid does not get its quantity cells here (ticket 04). Until then a saved row keeps its quantity when another cell is fixed.

Spec: `../spec.md` (Tables; Measures and quantities; What a transaction may hold; Database functions: Units (add only), Transactions; The quick-line reader: Quantity piece, Filling, Sources, The name being typed, The draft, Writing back; The list and the details; user stories 1 to 22, 76, 78, 79, 101, 102).

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] The `units` table and the `quantity`, `unit_id`, `size_quantity` and `size_unit_id` columns of `transactions` exist as the milestone lists them, and are in the released list of the schema test
- [x] A new migration inserts the six measures with fixed ids equal to their names, on an empty database and on one at the previous version
- [x] A shared pure module holds the measures with their kinds and factors, and reads and writes a quantity as whole thousandths without multiplying a decimal number; it is built test-first
- [x] `x2`, `x1.21 kg`, `x1.21kg`, `x2 pack (40 item)` and `x1 bottle (20 l)` read as the feature scope says, with `.` or `,` as the decimal mark, anywhere on the line
- [x] Marked as unreadable with a reason: a fourth decimal, a zero quantity, a second quantity, a size with no unit, a size on a measure, a size with no unit of its own, and a word after a quantity that is no unit and is not the last word being typed
- [x] A number with no `x` is never a quantity; `x2 pack (40 item)` alone gives quantity 2, unit pack, size 40 item (a done-when line), and no draft because there is no amount
- [x] The database refuses, in the write transaction: a zero quantity, a unit with no quantity, a size on a measure, half a size, and unknown unit ids
- [x] The word after a quantity and the word inside a size bracket get unit suggestions, measures and counted units together, matched without regard to capitals, with "Create unit …"
- [x] A unit name is one word and unique without regard to capitals; creating one that exists is refused
- [x] A quantity with no unit takes the unit of the item's newest transaction that has one, and "Reads as" says where it came from; with no typed quantity no unit is stored
- [x] A quantity works on a line with no item and on a receipt line
- [x] "Reads as" shows the quantity, unit and size; the details pane shows a Quantity row and a read-only Price per unit; the day card row shows the quantity after the item
- [x] Writing a saved transaction back as a quick line gives `x`, the quantity, the unit and the size, and reads again to the same fields
- [x] Fixing any cell of a saved row, deleting it and restoring it keep its quantity, unit and size
- [x] Transactions from before this ticket open unchanged

## Comments

Choices where the spec is silent:

- A unit name starts with a letter and has no space, `;`, `:`, `(` or `)`, because the quick line could not read it back otherwise.
- A word after a quantity with no unit is read as the start of the item when it is not the last word being typed. If neither is known, the reason names both: `No unit “pak” and no item “pak potato”.`
- A size that is not closed with `)` marks everything up to the note or the end of the line. Taking a unit inside the brackets does not type the `)`.
- "Reads as" always has its Quantity row, so the panel keeps its height while typing.
- In the details the Quantity row is always there and read-only until ticket 04. Price per unit comes after it, only when there is a quantity.
- A saved quantity with no unit is written back as `x2`. Read again it takes the item's last unit if there is one, as an empty category does today.
- A change that leaves a unit with no quantity, or a size on a measure, is refused and not tidied. The cells of ticket 04 have to send the cleared fields together.
