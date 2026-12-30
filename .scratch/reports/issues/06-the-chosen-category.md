# 06: The chosen category

**What to build:** The user presses Enter on a row of the list and a pane opens beside it for that category: its last 12 months as bars with the usual across them, its items, its shops, and its transactions. They see how it has moved and what is behind its amount, and can open one transaction on the Transactions page.

Spec: `../spec.md` (Implementation Decisions, "Shape", "Numbers", "Charts", "Keys"; user stories 36 to 40, 43, 50). The look: branch `prototype/reports`, the pane of layout B, a little wider.

**Blocked by:** 01 (Make the filter line usable by another page), 04 (What changed), 05 (Where it ends)

**Status:** resolved

- [x] Enter or a click on a row chooses its category; the pane is the second **Pane** of the page and shows the name, the amount, the usual and the change
- [x] The chosen category is in the address: a refresh shows it again, and one that no longer exists shows no pane
- [x] The bars are the 12 months ending with the shown month, the shown one marked, with the usual as a line across and named beside the chart. They are right also for months outside the span the report fetched
- [x] Hover and the arrow keys show a month's exact amount. Enter or a click on a month moves the report to that month, as a new history entry, with the category still chosen
- [x] Items: the items of the category's transactions in the month, by their parent item, largest first, with a last row "None" for lines without an item. Shops the same way
- [x] A list whose only row would be "None" is left out
- [x] The transactions are exactly those that make up the row's amount: their converted amounts add up to it to the minor unit, refunds included. Each shows its date, item or note, shop and its amount in its own currency
- [x] A chosen parent shows the lines of all its children and its own; a chosen child only its own; "No category" the lines with none
- [x] The transactions are read-only. Up and down walk the lists of the pane; Enter on a transaction opens it on the Transactions page through that feature's public entry
- [x] The pane's contents come from the pure function of the report and are tested there
- [x] Stories: the pane with both lists, with none, and the bars

## Answer

Enter or a click on a row of "What changed" opens its category in the second pane. The pane stands beside the lists and below the cards, as in layout B.

- **After today:** on the current month, a transaction dated after today is not in the card of the month, the corrections, the verdict, the lists or the pane. "What I have" (ticket 07) still counts it in the point of today, as the Wallets page does. This is one filter at the top of `reportOf`, in a commit of its own that can be reverted alone. The user confirmed it. A month that has not begun still shows its numbers, with no comparison. After a revert, the test "leaves out of a chosen category what is dated after today" goes too.
- **The read:** `reportRowsQuery` also gives the id, wallet, currency, note, item with its parent, and shop, the newest day first and a day in entering order. The pane's older five months are a second read with the same query, made only while a category is chosen.
- **The sums:** `reportOf(rows, dates, chosen)` gives `chosen`, from `chosenOf` in `logic/chosen.ts`: `amount`, `before`, `bars`, `items`, `shops`, `transactions`. It matches rows by the same keys as the lists (`keysOf` in `category-lines.ts`), so the two cannot disagree. `chosenLook` in `logic/chosen-look.ts` finds the category of the address among the stored ones, so the pane stays, with 0, in a month that has nothing of it.
- **The address:** `?chosen=<key of the line>`. Choosing a category takes the place of the history entry, as it is the same report. A month from the chart pushes one (`utils/open-month.ts`).
- **The pane:** `components/category-detail.tsx`, with `month-bars.tsx`, `share-row.tsx` and `chosen-transaction-row.tsx`. The items, the shops and the transactions are walked as one list and are one Tab stop.

For ticket 08:

- `ShareRow` takes `onOpen` for Enter and a click; `category-detail.tsx` gives it none yet, so the row is `aria-disabled` and only shows. "None" (`share.id === null`) stays that way. `share.id` is the parent item's where there is one, so the filter has to find its children too.
- `reportRowsQuery` is called twice in `reports-page.tsx`. Both calls need the filters.

For ticket 09:

- `areBarsRead` of `Chosen` says whether the rows reach back to the first bar. Where the report's own span holds the 12 months, give true and make no second read.
- `chosenOf` ends the bars with `month` and averages `usualMonths` for the line. A year and all time have to say which month is the last, and what the line is. The chart marks its last bar as the shown one.
- A transaction shows its day and month without the year.

Readings that the spec does not settle:

- **The line across the bars is the usual of a whole month**, named "usual month 980", also on the current month, where the pane's header says "usual 580 by day 18". The bars are whole months, and beside a usual cut at the 18th nearly every one of them would look too high.
- Enter on a row takes the keyboard into the pane, as on the other pages. A click leaves it on the row. A click on a transaction opens it too.
- After Enter on a month the tip of the chart goes away, as under it is another month by then. The chart keeps the keyboard.
- The chart begins at its oldest month when it takes the keyboard, which is how the library does it.
- A transaction with no item and no note shows the name of its category.
- From the desktop width up the cards stay in place, and the lists and the pane scroll by themselves. In a window too low for that the whole page scrolls.
- After a refresh a chosen child is in the pane, and its parent in the list is closed, since open parents are not in the address.
- On an empty address value, a deleted category, or Transfer, Debt or Correction, there is no pane.

Seen in Chrome on the built app with 20,000 transactions, at 1280, 1440 and 390 px. A step of a month took about 50 ms, and 80 ms with a category open. Ticket 10 measures it properly.
