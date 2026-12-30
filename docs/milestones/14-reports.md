# 14. Reports

**Goal:** see at once how a month is going, what changed against the usual, and where the money went.

## Stories

- I can see at once how a month is going: what I spent and earned, what is left, and how that compares with my usual.
- I can see where the current month will end at its pace.
- I can see which categories took more or less than usual.
- I can see how one category, item, shop, person or tag has moved over the last 12 months.
- I can see which items and shops a category's money went to.
- I can see what an event cost in total and by category.
- I can see how much I have in all wallets and how it has moved.
- I can open the transactions behind any category.

## Rules

[Reports](../planning/feature-scope.md#reports).

The look was chosen from a prototype on the branch `prototype/reports`: layout B, "Dashboard top", with the verdict of layout D above its cards.

## Not included

- Spreading an amount over its period, a custom date range, grouping by any field, a total quantity per item, saved reports, exporting a report and AI analysis (later versions)
- Budgets (later versions)
- A page per item with its prices (milestone 13)

## Done when

- [x] Transfers and debt transactions are in no number, also with one wallet filtered; a fee counts as an expense in Commission
- [x] A refund lowers the expense of its category
- [x] Every number is in the main currency, each transaction converted with its own stored rate
- [x] The verdict says what was spent, earned and left, how the spending compares, and which categories took more or less; on the current month it leads with the forecast
- [x] A month is compared with its usual, a month that is not over with the usual up to the same day, and a month with nothing before it with nothing
- [x] The forecast shows only on the current month, and is what is spent so far plus what the rest of the month usually costs
- [x] The list is ordered by the difference in money, shows a category that is usual but now empty, and a parent row opens to show its children
- [x] Income categories stand under their own heading below the expenses
- [x] Corrections are a fourth line on the card, shown only when there are any, and are in no other number
- [x] Choosing a category shows its months, its items, its shops and exactly the transactions that make up its amount
- [x] Choosing an item or a shop narrows the whole report to it, and Back returns to the report before
- [x] A year is compared with the year before, over the same span while it is not over, and has no forecast
- [x] "All time" with an event filter shows what the event cost in total and by category, with no comparison
- [x] "What I have" shows the total of all wallets at each month's end, at the rate of that day, and is hidden while a filter is set
- [x] A chart shows the exact amount of a point by mouse and by keyboard, and choosing a month in it moves the report there
- [x] A refreshed or duplicated tab shows the same report, and nothing is stored
- [x] With 20,000 transactions, opening a report and stepping a month stay under 200 ms

## Tables released

None. Nothing is stored for reports.
