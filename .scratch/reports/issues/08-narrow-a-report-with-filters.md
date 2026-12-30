# 08: Narrow a report with filters

**What to build:** The filter line of the search stands on the report. The user types `@wife` and the whole page (verdict, card, forecast, list, pane) is about what was spent with that person. In a category's pane they choose the item "Meat" and the report narrows to meat; Back returns to the report before.

Spec: `../spec.md` (Implementation Decisions, "Filters", "Shape"; user stories 13, 29, 41, 42, 47, 48).

**Blocked by:** 01 (Make the filter line usable by another page), 06 (The chosen category), 07 (What I have)

**Status:** resolved

- [x] The report's header holds the filter line with the same markers, suggestions and chips as the search, reused through the public entry of the Transactions feature
- [x] The filters are in the address of the report beside the report period and the chosen category, and survive a refresh
- [x] Every filter of the search narrows the report except `from` and `to`, which are not offered and are ignored in the address
- [x] With filters set, every part is worked out from the narrowed transactions: the verdict, the card with its usual, the forecast, both lists and the pane
- [x] A tag or person filter counts a transaction once, however many tags or people it has
- [x] With one wallet filtered the report is still in the main currency and still leaves transfers and debt transactions out
- [x] With no filter the report holds every transaction: today the search's filter query returns nothing for an empty list, and the report's read does not inherit that
- [x] "What I have" is hidden while any filter is set
- [x] Enter or a click on an item or a shop in the pane adds it as a filter, as a new history entry; Back returns to the report before, with its chosen category
- [x] Choosing the row "None" adds nothing, since no filter says "none"; it is not a link
- [x] Removing the last chip shows the whole report again
- [x] The Transactions page's search is unchanged by filters set on the report, and the other way round: each page holds its own

## Answer

The filter line stands in the header of the report, and every part of the page is worked out from the narrowed transactions.

- **The read:** `reportRowsQuery(first, last, filters)` in `src/db/reports.ts`. It takes the ids from `findQuery`, and with no filter it does not ask it, so it has every row. `findQuery` also gets the days of the span: a text of five years took 70 ms to look for, one of seven months 30 ms.
- **The address:** `readSearch` moved to `utils/read-search.ts`, as `logic` may not import the Transactions feature. It joins the filters with the month and the category of `logic/report-search.ts`. `leftOut` there names `from` and `to`.
- **The filters of the page:** `hooks/use-report-filters.ts` gives `line`, `filters` (with the text still typed, undefined until the names can be looked up), `isNarrowed` and `narrowTo`. With no filter nothing waits for the names.
- **An item or a shop of the pane:** `narrowReport` in `utils/narrow-report.ts`, with a new history entry.
- `walletNamesQuery` in `src/db/wallets.ts` is new: `walletsQuery` also works out the balances, which made the page open about 50 ms later.

For ticket 09:

- **The read:** `filters` goes into both calls of `rowsOfMonths` in `reports-page.tsx`. Only the first and the last month there change with the period.
- **The address:** `withFilters` in `utils/narrow-report.ts` names the params that stay when the filters change, today `month` and `chosen`. A param for a year or all time has to be named there too, or a typed filter drops it. The other steps spread the whole address and keep it.
- `hasForecast` in `logic/report.ts` says whether the card of the forecast shows, before the rows are read.
- `filtersKey` of `CategoryDetail` takes the bars away when the filters change. Bars that mean something else in another period need the same.

While a filter is typed, seen in Chrome on the built app with 20,000 transactions:

- A name such as `@wife` changes nothing until the space after it. Text applies with every letter, as in the search, and the page then has no numbers for about 30 ms, as after a step of a month. It blinks with each letter. Keeping the old numbers for that moment would be steadier, but they would be wrong under the new text.
- The names in "What changed" stay meanwhile, so the scroll place does too. The lists of the pane are only transparent now, as a hidden row loses the keyboard. After Enter on an item the keyboard is still on it.
- The bars go away until they are read, since they are of the filters before.
- `prefix f` to the first number took about 330 ms, and about 300 ms before this ticket, on a busy laptop. The runs differ by 100 ms, so ticket 10 has to measure it.

Readings that the spec does not settle:

- **An item is chosen while others are filtered:** any value of a field matches, so adding it to `item:Bread` would widen the report. The chosen one takes the place of the others of its field. Where the filter is a child, such as `item:Beef`, the row "Meat" is only its beef, so the filter stays Beef. So the report always narrows to what the row says.
- Enter, Escape and down in the line go to the first row of the lists, once the rows are those of the filters. Where nothing matches, the box around the lists takes the keyboard.
- Text that is typed and not entered narrows the report and is not in the address, as on the Transactions page, so a refresh drops it.
- On a phone the pane covers the header, so the chip of a chosen item shows only after going back to the lists.
- `prefix /` still goes to the search of the Transactions page. The line of the report is reached with Tab.
