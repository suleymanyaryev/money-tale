# 16: Warnings on a proposal

**What to build:** A proposal tells me what does not fit in its rows. A discount on the whole receipt and the lines the reader could not place stand at the foot of the grid, word for word, and are in no row. The total check of a receipt works on the proposal's rows and printed total. When a saved receipt has the same shop, date and printed total, a warning says so and names the three, and I can still accept.

Today's total check reads the saved lines of a receipt with their stored sign. Proposed rows are unsaved and unsigned, so their signed amounts are worked out for it. The Discount field of the slip is not shown on a proposal (ticket 06), so a printed discount on the whole receipt is only shown, with the advice to type it after accepting.

Spec: `../spec.md` (user stories 62 to 66; The proposal; The look). The look is variant C of the prototype, without "Show it".

**Blocked by:** 04, 06, 12 (12 and this ticket both change the function that builds the rows and what is drawn under the grid's rows)

**Status:** resolved

- [x] The receipt-wide discount shows at the foot of the grid as printed, changes no row's amount, and is not saved
- [x] Its foot row says "After accepting, type it into Discount on the receipt to spread it." Nothing spreads it over proposed rows
- [x] Each unplaced line shows at the foot of the grid, word for word, and is not saved
- [x] The foot rows are drawn after the rows of the grid and are not among them, so no key selects them. A screen reader reads them as a note under the grid
- [x] The total check counts every proposed row. A row adds its amount as money out, or as money in when its category is an income category or it is a refund; a row with no amount adds nothing. A row in a wallet of another currency is left out and named, as today. The check follows edits to rows and to the printed total
- [x] `totalCheck` of today is reused, with the signed amounts worked out for it
- [x] The duplicate warning shows when a saved receipt has the same shop, date and printed total, and follows changes of the three in the header
- [x] It is not asked while the shop is a new name or the printed total is empty. While the question has not answered, no warning shows; a test answers late
- [x] The warning names the shop, the date and the total, has no button, and does not block Accept
- [x] A header field the reader named as unsure says so beside it
- [x] After accepting, none of the warnings is left on the page
- [x] Tests: pure for what goes to the foot and for the signed amounts, a page test for each warning; stories for the foot rows and the warning; pictures in both themes were looked at

## Answer

A proposal says what does not fit in its rows, and nothing of that is saved. In `src/features/transactions`:

- `logic/proposal-warnings.ts`: what of a reading goes to the foot and which fields of the header are in doubt (`proposalWarnings`), which doubts an edit leaves (`doubtsLeft`), and the signed lines for `totalCheck` (`linesOfProposal`). The ready scan of the store holds the first as `warnings`.
- `components/proposal-foot.tsx`: the foot, a note after the table of the grid and in the same scrolling box. It shows also when the proposal has no rows (`components/no-rows.tsx`, taken out of `entered-grid.tsx`).
- `components/same-receipt.tsx`: the warning, above the header. `proposal-pane.tsx` asks for it, and shows it only while the answer is about the shop, date and total that the header has now.
- `slip-row.tsx`: "The reader was not sure of the date." under the field, until that field is changed. The look of a typed receipt is the same as before, picture for picture.

Choices that the ticket leaves open:

- The foot scrolls with the rows, as in the prototype. No key selects it, so moving the cursor to the last row brings it into view.
- A discount of zero and an empty unplaced line are not shown.
- The warning gives the total with no currency, since the saved receipt may be in another one (ticket 04 compares only the number).
- On a phone the foot is as wide as the pane, not as the wider table, so that it is read without scrolling sideways.

Not checked in a real browser with a real database: only the stories and the page tests.
