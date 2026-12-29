# 16: Warnings on a proposal

**What to build:** A proposal tells me what does not fit in its rows. A discount on the whole receipt and the lines the reader could not place stand at the foot of the grid, word for word, and are in no row. The total check of a receipt works on the proposal's rows and printed total. When a saved receipt has the same shop, date and printed total, a warning says so and names the three, and I can still accept.

Today's total check reads the saved lines of a receipt with their stored sign. Proposed rows are unsaved and unsigned, so their signed amounts are worked out for it. The Discount field of the slip is not shown on a proposal (ticket 06), so a printed discount on the whole receipt is only shown, with the advice to type it after accepting.

Spec: `../spec.md` (user stories 62 to 66; The proposal; The look). The look is variant C of the prototype, without "Show it".

**Blocked by:** 04, 06, 12 (12 and this ticket both change the function that builds the rows and what is drawn under the grid's rows)

**Status:** ready-for-agent

- [ ] The receipt-wide discount shows at the foot of the grid as printed, changes no row's amount, and is not saved
- [ ] Its foot row says "After accepting, type it into Discount on the receipt to spread it." Nothing spreads it over proposed rows
- [ ] Each unplaced line shows at the foot of the grid, word for word, and is not saved
- [ ] The foot rows are drawn after the rows of the grid and are not among them, so no key selects them. A screen reader reads them as a note under the grid
- [ ] The total check counts every proposed row. A row adds its amount as money out, or as money in when its category is an income category or it is a refund; a row with no amount adds nothing. A row in a wallet of another currency is left out and named, as today. The check follows edits to rows and to the printed total
- [ ] `totalCheck` of today is reused, with the signed amounts worked out for it
- [ ] The duplicate warning shows when a saved receipt has the same shop, date and printed total, and follows changes of the three in the header
- [ ] It is not asked while the shop is a new name or the printed total is empty. While the question has not answered, no warning shows; a test answers late
- [ ] The warning names the shop, the date and the total, has no button, and does not block Accept
- [ ] A header field the reader named as unsure says so beside it
- [ ] After accepting, none of the warnings is left on the page
- [ ] Tests: pure for what goes to the foot and for the signed amounts, a page test for each warning; stories for the foot rows and the warning; pictures in both themes were looked at
