# Reports

Status: resolved

Milestone: `docs/milestones/14-reports.md`, tracked by GitHub issue #14 ("14. Reports"), which this work closes. Its done-when checks are the acceptance criteria of this spec. Product rules: the section "Reports" of `docs/planning/feature-scope.md`, with "Currencies and rates", "Categories", "Transfers and fees", "Debts", "Balance check and corrections" and "Moving by keyboard". Decisions already made: `docs/adr/0002-transfer-is-two-linked-transactions.md`, `docs/adr/0004-the-amount-is-signed.md`, `docs/adr/0005-navigation-keys-sit-behind-a-prefix.md`. The look: the branch `prototype/reports` (commit `1eff37ae`), layout B "Dashboard top" with the verdict of layout D above its cards. Words in **bold** are defined in `GLOSSARY.md`.

## Problem Statement

I record everything, and I can find any transaction, but the app never tells me how I am doing. To know whether this month is heavier than usual I would add up months in my head. I cannot see which categories grew, where the month will end, how the food money splits over items and shops, what an event cost, or whether what I have in all is growing.

A page that only groups amounts by a field would not help: the search with its total already answers "how much on X in March". I need answers, not a table to operate.

## Solution

A Reports page for a monthly review, opened with `prefix f`. It opens on the current month and reads top to bottom:

1. **The verdict**: up to three sentences. "On the way to about 4,600 this month, 300 more than usual. So far you spent 3,420 and earned 5,300, which leaves +1,880. Food and Home took more than usual; Transport, Health and Clothes took less."
2. **Three cards in a row**: the month's income, expense and difference beside their **Usual**; where the month ends, as a line chart; what I have in all wallets, as an area chart of month ends.
3. **What changed**: the expense categories ordered by how far they are from their usual, then the income categories.

Choosing a category opens a pane with its months as bars, its items, its shops and its transactions. Choosing an item or shop there narrows the whole report to it. The filter line of the search narrows a report to a person, a tag, an event or a wallet. Besides a month, the **Report period** can be a year or all time.

## User Stories

The verdict

1. As the user, I want the page to say in a sentence what I spent, earned and have left, so that I get the answer before any table.
2. As the user, I want the current month's verdict to lead with where it will end, so that I know how I am going while I can still act.
3. As the user, I want the verdict to say how the spending compares with my usual, so that a number has a meaning.
4. As the user, I want "about as usual" when the difference is within 5%, so that noise is not reported as news.
5. As the user, I want more than usual in red and less in green, with no words of praise or blame, so that the page states facts.
6. As the user, I want the last sentence to name up to three categories that took more and three that took less, so that I know where to look.
7. As the user, I want small differences left out of that sentence, so that Commission at −10 is never named.
8. As the user, I want the sentence left out when there is nothing to name or nothing to compare with, so that the page never invents a finding.

The month card

9. As the user, I want income, expense and the difference, each beside its usual and the change, so that I can check the verdict.
10. As the user, I want an unfinished month compared with the usual up to the same day, labelled "by day 18", so that a half month is not called cheap.
11. As the user, I want a finished month compared whole.
12. As the user, I want corrections as a fourth line only when there are any, marked as not in the numbers above, so that the gap to the Transactions page is explained.
13. As the user, I want transfers and debt transactions in no number, also with one wallet filtered, so that moving my own money is never spending.
14. As the user, I want a fee to count as an expense in Commission.
15. As the user, I want a refund to lower its category and the expense, and an income taken back to lower the income.
16. As the user, I want a "to finish" line with no category counted by its sign under "No category", so that nothing is missing from the totals.
17. As the user, I want every number in the **Main currency**, each transaction converted with its own **Rate**, so that changing a rate today moves no old month.
18. As the user, I want whole numbers on the report, so that it reads quickly.

The usual

19. As the user, I want the usual to be the average of the six months before, with an empty month counting as zero, so that one odd month does not spoil the comparison.
20. As the user, I want the usual to use the months there are when fewer than six exist, so that the page is useful before the MoneyLover import.
21. As the user, I want no comparison at all on a month with nothing before it, so that I never see a difference against zero.

The forecast

22. As the user, I want "about 4,600 by the end of the month, usual 4,300" on the current month, so that I see the end at this pace.
23. As the user, I want the forecast to be what is spent so far plus what the rest of the month usually costs, so that rent paid on the 1st does not distort it.
24. As the user, I want a chart of this month day by day, a dashed line to the forecast and the usual month faint behind it.
25. As the user, I want no forecast on a past month, a year or all time.

What I have

26. As the user, I want the total of all wallets now and at the end of each of the last 12 months, so that I see whether it grows.
27. As the user, I want each past month's end converted with the rate valid on that day, so that an old month does not move when today's rate changes.
28. As the user, I want archived wallets counted in the months they held money, and debts left out.
29. As the user, I want this card hidden while a filter is set, since a wallet total cannot be narrowed.

What changed

30. As the user, I want the expense categories listed with the amount, the usual and the change, ordered by the size of the change in money, so that the biggest surprise is first.
31. As the user, I want a category that is usually 300 and now 0 still listed.
32. As the user, I want a parent row to open and show its children.
33. As the user, I want each row's bar drawn against its own usual, with what is over or under marked, so that Rent does not flatten every other bar.
34. As the user, I want the income categories below, under their own heading, without a switch.
35. As the user, I want the list ordered by amount, with bars against the largest row, where there is no comparison.

The chosen category

36. As the user, I want to choose a category and see its last 12 months as bars with the usual across them, so that I see how it has moved.
37. As the user, I want its items and its shops in the report period, largest first, with a last row "None".
38. As the user, I want a list of items or shops left out when "None" would be its only row.
39. As the user, I want its transactions listed, each in its own currency, and they are exactly the ones that make up its amount.
40. As the user, I want a parent to show the lines of all its children and a child only its own.
41. As the user, I want to choose an item or a shop and have the whole report narrowed to it, so that I can see how meat has moved over a year.
42. As the user, I want Back to return to the report before.
43. As the user, I want Enter on a transaction to open it on the Transactions page, so that I can fix it there.

Report periods and filters

44. As the user, I want to step to the previous and the next month.
45. As the user, I want a year, compared with the year before, and an unfinished year compared with the same span of the year before, with a note that says so.
46. As the user, I want all time, with no comparison, so that with an event filter I see what the event cost in total and by category.
47. As the user, I want the filter line of the search on the report, with the same markers and chips, so that I can narrow a report to a person, a tag, an event, a wallet, a category, an item, a shop, text, an amount or a **Period**.
48. As the user, I want no date filters there, since the report period takes their place.

Charts

49. As the user, I want the exact amount of a chart point on hover and by arrow keys.
50. As the user, I want choosing a month in a chart to move the report to that month.
51. As the user, I want the charts readable in light and dark.

Around the page

52. As the user, I want Reports in the main navigation after Debts, opened with `prefix f` from anywhere and listed in the command palette.
53. As the user, I want everything on the page reachable by keyboard alone.
54. As the user, I want a refreshed or duplicated tab to show the same report, and a second tab to hold its own.
55. As the user, I want the page to work with the network off.
56. As the user, I want the page readable at phone width, in one column, with the chosen category opening over it.
57. As the user, I want a report to open, and a month step to answer, without a visible wait with 20,000 transactions.
58. As the user, I want numbers that have not been answered yet to show as nothing, never as zero.

## Implementation Decisions

Shape

- A new feature, Reports, with a page mounted by a new route and a new entry in the sections list after Debts. It follows the list-and-pane pattern of the other pages (the `add-a-list-page` skill), without actions, Delete or merge: the page writes nothing.
- The page is layout B of the prototype: the report period control and the filter line in the header; the verdict as a band; three cards in a row (the month, where it ends, what I have); the list below; the chosen category in a pane on the right, a little wider than in the prototype. Prototype code is not copied in: it was written without tests or the layer rules.
- The whole report is kept in the address of the page: the report period (a month, a year or all time), the filters, the chosen category. Nothing goes to storage or to a store, except interface state such as which parents are open. Choosing an item or shop, and moving to a month from a chart, push a history entry; stepping a month replaces it.

Numbers

- `src/db` fetches rows; pure `logic` does all sums. One entity module for reports holds two reads:
  - the slim rows of a date span under the filters: date, amount, rate, category, item, shop, wallet currency and what a transaction row needs to be listed. Transfers, debt transactions and the halves they consist of are left out in SQL. Corrections are fetched and marked. It reuses the search's filter query for the narrowing, and an empty filter list means every row, not none.
  - what "what I have" needs: per wallet its currency, opening balance and the sum of its transactions up to each month end, with the rate list.
- One span is fetched per report: from the first day the comparison needs to the last day of the report period (for a month: seven months; for a year: two years; all time: everything). The pane's 12 months come from the same rows where the span holds them, else from a second read.
- One pure function takes the rows, the report period and today's date and returns the whole report: the verdict as data (pattern and numbers, not text), the card, the forecast with its three series, the two lists with children, and for a chosen category its months, items, shops and transactions. A second pure function turns balances and rates into the month-end totals. Conversion uses the same per-row rounding as the search total, so the two pages agree to the minor unit.
- The rules these functions implement are those of the feature scope. The ones easy to get wrong:
  - the side comes from the **Category kind**; the sign only where there is no category;
  - the usual averages the six months before the shown month, an empty month as zero, using only months on or after the month of the first transaction of the profile;
  - "by the same day": each usual month is cut at the shown day, or at its last day when shorter;
  - the forecast is spent so far plus the average, over the same months, of what was spent after that day;
  - "about as usual" is a difference within 5% of the usual; the last sentence skips a difference under 1% of the usual expense and names at most three per side;
  - an unfinished year is compared with the year before up to the same month and day.
- Whole numbers are a matter of display only: sums are in minor units, rounded when shown.

Filters

- The reading of the filter line, its chips and the filter list are reused from the Transactions feature through its public entry, not written again. What ties them to the Transactions route today is loosened so that a page can say where its filters live. The date filters `from` and `to` are not offered on the report and are ignored when found in its address.
- No new search filter is added. The report needs no "no category" or "none" filter, because the pane lists the rows that were summed and never sends the user to the search to see them.
- Opening one transaction from the pane goes to the Transactions page with that transaction chosen, through the public entry of the Transactions feature.

Charts

- Recharts is added as a dependency. It is used for three charts only: the forecast line, the area of month ends, the bars of a category's months. Their colours come from the tokens. The bars beside list rows are plain styled boxes.
- The charts' code loads when the Reports page is first opened, and is cached for offline use with the rest of the app.
- A chart has a name for assistive technology, takes focus, and answers the arrow keys with the amount of the point; Enter on a month moves the report there.

Keys

- Reports is a **Page key**: `prefix f`, from every page. "Forgive the rest" on the Debts page moves from `prefix f` to `prefix g`.
- On the page: the keys that step a month are those of the Transactions list header. In the list, up and down move, Enter chooses the row for the pane, right opens a parent and left closes it. The pane is the second **Pane**, with its lists and transactions walked by up and down; Enter on an item or shop adds the filter, Enter on a transaction opens it.
- Every command is listed in the command palette and the shortcuts dialog, and says `usable` in the way the coding standards ask.

Tabs and storage (the list of `CODING_STANDARDS.md`)

- A second tab holds its own report in its own address. A refreshed, reopened or duplicated tab reads the report from its address. A page brought back by Back shows the report of that address. A sleeping tab, when woken, shows live numbers again, since the reads are live queries. A tab on the old version has no Reports page until it updates. No save runs on this page. When all tabs close, only the history with its addresses stays.

Schema

- No table and no column. Nothing is stored for reports, and nothing is added to the backup.

## Testing Decisions

A good test checks what the user can rely on: these transactions give this verdict, this row holds exactly these lines. It does not check which SQL ran, how components are split or what a chart draws.

The seams are those of milestones 4 to 10, agreed with the user. No new seam.

1. **Pure functions (main seam).** Prior art: month flows, the matches total, day entries.
   - sides: an expense, an income, a refund, an income taken back, a fee, a correction, a line with no category of each sign
   - conversion of two currencies with typed rates, agreeing with the search total
   - the usual with six, two and no months before; an empty month in between; a category empty now
   - an unfinished month by the same day; day 31 against shorter months; a finished month
   - the forecast: its number and its three series; none on a past month
   - the lists: order by difference, order by amount with no comparison, parents with children, income apart
   - the verdict: each pattern; "about as usual" at the 5% limit; the 1% limit; three per side; nothing to name
   - a year, an unfinished year, a year with nothing before; all time
   - a chosen parent and child: months, items and shops with "None", lists left out, and transactions that add up to the row
   - month-end totals: two currencies with a rate that changes, an archived wallet, a month before the first transaction
2. **Database functions on real SQLite.** Prior art: the find tests.
   - a transfer, an exchange with a fee and a debt transaction are left out, the fee is in; the same with one wallet filtered
   - each kind of filter narrows the rows; no filter gives every row
   - the bounds of a span; balances up to each month end
3. **The page, rendered with the database functions replaced.** Prior art: the Debts and Transactions page tests.
   - every key of "Keys", each with the field inside its pane
   - the address there and back, with broken values; a late answer shows nothing first, never zero
   - choosing an item adds a filter and hides "what I have"; a chart month moves the report; Back
4. **One end-to-end test, offline and by keyboard only.** Prior art: the milestone flows. Enter transactions in two months, open Reports with `prefix f`, read the verdict and a row, choose a category, narrow to an item, go Back, reload and find the same report.
5. **Speed.** Two steps added to the 20,000-transaction run: opening a report and stepping a month, each under 200 ms. Not part of `pnpm check`; the numbers are written in the ticket.

Stories: the verdict (unfinished month, finished, year, all time, no comparison); the card with and without corrections; a list row (over, under, empty now, no comparison, parent open); each of the three charts; the pane with and without item and shop lists. After a change of look, the story pictures are read in light and dark.

## Out of Scope

- A switch to group by any field, two group-by fields, a custom date range, a week view: the page answers fixed questions, and filters cover the rest.
- A total quantity per item: price history (milestone 13) answers "how much and at what price".
- Spreading an amount over its **Period**, saved reports, exporting a report, AI analysis, budgets: later versions.
- Debts in "what I have": they stay on the Debts page.
- A special view for the two homes: the tag filter gives it.
- New search filters, and editing a transaction on the report page.
- Pie charts.

## Further Notes

- Until the MoneyLover import (milestone 15) there are few months of data, so the short-history cases of the usual are what the user sees first. They deserve the same care as the full case.
- The prototype found that item and shop lists are thin outside food categories, and that one scale for all bars makes them unreadable. Both are settled above.
- After the last ticket: the changelog session with the user, then the boxes of `docs/milestones/14-reports.md` and of "Every milestone is done only when" are ticked.
