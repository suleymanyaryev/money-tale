# 12: Matches and marks

**What to build:** A line that the same shop printed before gets the item, product, category, unit and size of my newest transaction with that printed text, and needs no look. A line that differs by one letter, or is cut short, gets the same and is marked. A line with no earlier match is marked too, and so is a row whose quantity times unit price is not its printed amount, one with a field the reader was unsure of, one whose unit is unknown, one with no item, and one printed with a minus. A marked row says why in a line under it. Alt+N takes me to the next marked row, also while I type. When I correct the shop in the header, the rows I have not edited are matched again.

The grid has no unit price cell and the table has no such column: the read unit price is kept on the proposed row only (ticket 06), for the mark.

Spec: `../spec.md` (user stories 48 to 56, 67 and 78; The proposal, "Building the rows"; Keys and commands; Testing Decisions 2). Take over what ticket 02 says under `## Answer`.

**Blocked by:** 04, 06

**Status:** ready-for-agent

- [ ] The same printed text is equal after lower-casing and collapsing repeated spaces; the newest transaction of that text at the shop gives item, product, category, unit and size; quantity and amount still come from the receipt
- [ ] A near text is one that differs by one letter (changed, missing or added), or where one is the beginning of the other and the shorter has at least 6 letters; two letters apart is no match
- [ ] A near match fills the row like the same text and is marked with the earlier text in its reason
- [ ] From a match, a category or a wallet that is archived and an item, product or unit that is gone are not taken; the row is then filled as far as it can be and marked "only a part of the earlier row could be used"
- [ ] A unit and a size from a match are shown on the row also with no quantity, and are dropped on Accept as for a typed row (ticket 04)
- [ ] With no match the reader's suggestion is taken as ticket 06 takes it, and the row is marked "no earlier match"
- [ ] With no fitting item the printed text is the "Create ..." item, and the row is marked as a new item. A row whose printed text cannot be an item name is marked "no item could be proposed"
- [ ] A row is marked when the read quantity times the read unit price differs from the printed amount (before a line discount) by more than one minor unit, with the product and the printed amount in the reason. A line with no quantity or no unit price has no such mark
- [ ] A row is marked when the reader named any of its fields as unsure (quantity, unit, size, unit price, amount, discount, printed text), with the field in the reason, and when its printed unit is none of my units
- [ ] A line printed with a minus is marked, and its reason says to set `!refund` or delete the row
- [ ] A row has one mark that lists all its reasons, in a line under the row
- [ ] Marked rows do not block Accept, and no mark is stored or shown once the proposal is accepted
- [ ] "Next row to check" is `alt+n`. It moves to the next marked row and wraps to the first; with no marked row the command is not usable. It works while typing: the value being typed is kept first
- [ ] On a Mac, Option+N in a cell must not leave a `˜` in the text; check it in Chrome and Safari. If it does, the key is `alt+m`, and the ticket's answer and the spec's "Keys and commands" say so
- [ ] Editing a cell takes away the reasons about it: the item cell the reasons "only a near match", "no earlier match", the new item and "no item could be proposed"; the quantity or the amount cell the reason about quantity times unit price, the minus, and the reader's doubt about that number; the unit cell the unknown unit. A row with no reason left has no mark
- [ ] Changing the shop in the header matches again every row the user has not edited and leaves an edited row as it is; with a shop that is a new name, no row has a match
- [ ] A match is asked from the database once per proposal and shop, not once per row
- [ ] On a first scan at a shop every row has a mark: "no earlier match", the new item, or "no item could be proposed"
- [ ] Pure tests cover each case; a page test goes from a reading with earlier transactions to the rows, the reasons, Alt+N and the shop change
- [ ] Stories for the line under a row with each reason; pictures in both themes were looked at
