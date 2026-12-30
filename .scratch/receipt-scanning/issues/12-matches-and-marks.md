# 12: Matches and marks

**What to build:** A line that the same shop printed before gets the item, product, category, unit and size of my newest transaction with that printed text, and needs no look. A line that differs by one letter, or is cut short, gets the same and is marked. A line with no earlier match is marked too, and so is a row whose quantity times unit price is not its printed amount, one with a field the reader was unsure of, one whose unit is unknown, one with no item, and one printed with a minus. A marked row says why in a line under it. Alt+N takes me to the next marked row, also while I type. When I correct the shop in the header, the rows I have not edited are matched again.

The grid has no unit price cell and the table has no such column: the read unit price is kept on the proposed row only (ticket 06), for the mark.

Spec: `../spec.md` (user stories 48 to 56, 67 and 78; The proposal, "Building the rows"; Keys and commands; Testing Decisions 2). Take over what ticket 02 says under `## Answer`.

**Blocked by:** 04, 06

**Status:** resolved

- [x] The same printed text is equal after lower-casing and collapsing repeated spaces; the newest transaction of that text at the shop gives item, product, category, unit and size; quantity and amount still come from the receipt
- [x] A near text is one that differs by one letter (changed, missing or added), or where one is the beginning of the other and the shorter has at least 6 letters; two letters apart is no match
- [x] A near match fills the row like the same text and is marked with the earlier text in its reason
- [x] From a match, a category or a wallet that is archived and an item, product or unit that is gone are not taken; the row is then filled as far as it can be and marked "only a part of the earlier row could be used"
- [x] A unit and a size from a match are shown on the row also with no quantity, and are dropped on Accept as for a typed row (ticket 04)
- [x] With no match the reader's suggestion is taken as ticket 06 takes it, and the row is marked "no earlier match"
- [x] With no fitting item the printed text is the "Create ..." item, and the row is marked as a new item. A row whose printed text cannot be an item name is marked "no item could be proposed"
- [x] A row is marked when the read quantity times the read unit price differs from the printed amount (before a line discount) by more than one minor unit, with the product and the printed amount in the reason. A line with no quantity or no unit price has no such mark
- [x] A row is marked when the reader named any of its fields as unsure (quantity, unit, size, unit price, amount, discount, printed text), with the field in the reason, and when its printed unit is none of my units
- [x] A line printed with a minus is marked, and its reason says to set `!refund` or delete the row
- [x] A row has one mark that lists all its reasons, in a line under the row
- [x] Marked rows do not block Accept, and no mark is stored or shown once the proposal is accepted
- [x] "Next row to check" is `alt+n`. It moves to the next marked row and wraps to the first; with no marked row the command is not usable. It works while typing: the value being typed is kept first
- [ ] On a Mac, Option+N in a cell must not leave a `˜` in the text; check it in Chrome and Safari. If it does, the key is `alt+m`, and the ticket's answer and the spec's "Keys and commands" say so
- [x] Editing a cell takes away the reasons about it: the item cell the reasons "only a near match", "no earlier match", the new item and "no item could be proposed"; the quantity or the amount cell the reason about quantity times unit price, the minus, and the reader's doubt about that number; the unit cell the unknown unit. A row with no reason left has no mark
- [x] Changing the shop in the header matches again every row the user has not edited and leaves an edited row as it is; with a shop that is a new name, no row has a match
- [x] A match is asked from the database once per proposal and shop, not once per row
- [x] On a first scan at a shop every row has a mark: "no earlier match", the new item, or "no item could be proposed"
- [x] Pure tests cover each case; a page test goes from a reading with earlier transactions to the rows, the reasons, Alt+N and the shop change
- [x] Stories for the line under a row with each reason; pictures in both themes were looked at

## Answer

A proposed row takes what the same or a near printed text at the shop had, and says in a line under it why it needs a look. In `src/features/transactions`:

- `logic/printed-text.ts`: which earlier text is the same or near. Letters are counted as characters, so a digit, a space or a dot counts too.
- `logic/row-reasons.ts`: every reason, as a sentence with the cells it is about, and which reasons an edit takes away.
- `logic/proposal.ts`: `proposedHeader` and `proposedFields` took the place of `buildProposal`, as the matches can only be asked for once the shop is known.
- `showProposal(reading, lists, top)` is a promise now. It opens nothing when the `scan` of the store is no longer the one it had when it was called. So put the scan in the store before the call, and do not replace that object while the call runs.
- `matchRowsAgain` (`utils/proposal.ts`) runs after a change of the shop. The header changes at once, and the matches come when the database has answered, only if that shop is still there.
- A row keeps the line as read in `line` until the user edits it. Without one, a row is not matched again.

**The key is `alt+m`, not `alt+n`.** Not seen on a real keyboard: a key sent by Playwright gives the plain letter `n` in Chrome and WebKit, with no accent begun, so it cannot show the `˜`. The choice rests on how the keys work: Option+N is a dead key on a Mac, and there are reports that Chrome starts the accent before the page gets the key, so that `preventDefault` comes too late. Option+M types a plain `µ`, which `preventDefault` stops, and is found by its place on the keyboard (`event.code`). With `alt+m`, Playwright in both browsers kept the typed item, went to the next marked row and left nothing in the cell. By hand, in Safari and in Chrome: type in a cell of a proposal and press Option+M; the cursor goes to the next marked row, and no `µ` is left.

Not met yet: the check of the key by hand above.

Accept (ticket 10) waits for the matches of a shop that was just changed, through `keepOfHeader`, so it never saves those of the shop before.

Choices that the ticket leaves open:

- A line with a match, the same or near, is not marked for a printed unit that is not in the lists: it has the unit of the match. Otherwise a shop that prints such a unit would have every line marked at every scan.
- What the earlier row did not have (no item, no category, no unit) is left empty too, with no mark.
- With no match a row has one of "No earlier match.", "The item is new." and "No item could be proposed.", as the last says more than the first.
- Typing `!refund` in More also takes the reason of the minus away, since that reason asks for it.
- "Only a part of the earlier row could be used" goes with an edit of the cell that was left empty. With several, each has to be edited.
- The doubt about the size goes with the unit or the quantity cell, that about the unit price with the quantity or the amount, and that about the discount with the amount or More. A doubt about `price_before_discount`, which the app does not use, gives no mark.
- "Next row to check" goes to the item cell. The bar at the bottom says how many rows are left to check.
