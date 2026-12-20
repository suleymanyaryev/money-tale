# Reports in version 1

Type: grilling
Status: resolved
Blocked by: 03, 06, 07

## Question

Which questions must version 1 answer, and which recorded fields does each need?

Starting list: spending by category and by tag over a period; income against expense per month; balance per wallet; price history of a product. Check against the labels decided earlier: by place (`#home-ag` against `#home-dz`), by person, by event hashtag. How are amounts in several currencies added up?

From "Wallets, transfers, exchange and corrections": reports convert each transaction with its own stored rate; the total of all wallet balances uses today's rate. Transfers are never income or expense, fees are expenses in Commission, and corrections are their own line.

From "Products, quantity, units and price history": Price history is a page per item with a list and the last, lowest and highest price, grouped by comparable unit. Only its charts are open here. Refunds are left out of it; other currencies use the transaction's own rate.

From "People and debts": debt transactions are neither income nor expense. The totals "owed to you" and "owed by you" stand beside the wallets, converted with the current own rate. The debts list and the person page are settled there.

From "Categories": two levels, and a parent's total includes its children and its own lines; the colour is per top-level category; archived categories stay in reports; Commission is an ordinary expense; Transfer, Debt and Correction are neither income nor expense; "to finish" lines with no category count as money out.

## Answer

Resolved with the user on 2026-12-20. Reports are worked out from what transactions already hold; they need no new stored field.

### One report page

- A report is three choices: a period, any of the search filters (wallet, category, item, person, event, tag, shop), and one "group by" field. There are no separate fixed reports.
- Group by is one of: category (default), item, person, event, tag, shop, wallet, month.
- Categories and items group by the parent, and a parent row opens to show its children.
- Place against place (`home-ag` against `home-dz`) is group by tag. "What did `home-ag` cost by category" is the tag as a filter with group by category.
- Selecting a row opens the transaction list with the same period and filters plus that row's value.

### Period

- The report opens on the current month, with keys for the previous and the next one.
- The other choices are a year, a custom date range and "all time".
- Group by month shows one row per month of the period. There is no week view and no group by day.
- A transaction counts in the month of its date. Its period (salary for June to November) is shown and can be filtered, but amounts are not spread over it.

### What is counted

- The top of the report shows income, expense and the difference for the period. Corrections are a fourth line, shown only when there are any.
- Transfers and debt transactions are left out entirely, also when grouped by person or wallet. Fees count as expenses in Commission.
- "To finish" lines with no category count under a row named "No category".
- A switch chooses expense (default) or income, and the rows show only that side. The top numbers always show both sides, and group by month shows both.
- A refund stays on the expense side and lowers it.
- Group by item, person, event, tag or shop has a last row "None" for transactions where that field is empty.
- A transaction with several tags or several people counts in full under each. Rows of a tag or person report can add up to more than the total, so they show no share of the total, and the page says so.
- Every total is in the main currency, each transaction converted with its own stored rate, also when the report is filtered to one wallet in another currency. The transaction list still shows each amount in its own currency.
- Each total and each row also shows the amount of the previous period of the same length. "All time" has none. There are no averages and no forecasts.
- Group by item also shows the total quantity of a row when all its lines share one comparable unit (potato: 14.3 kg). Mixed units show no quantity.

### Charts

- Horizontal bars beside the rows of a report.
- A bar per month for income and for expense when grouped by month.
- On the price history page, one line of price per comparable unit over time, with a point per purchase and a filter by product.
- No pie charts.

### Later versions

- Spreading an amount over the months of its period.
- A chart of the total balance per month.
- Saved reports, exporting a report to a file, tables with two group-by fields at once, and AI analysis of spending.
