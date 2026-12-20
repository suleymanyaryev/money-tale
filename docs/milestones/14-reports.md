# 14. Reports

**Goal:** see where the money went and came from, for any period and by any field.

## Stories

- I can see income, expense and the difference for a period, beside the previous period.
- I can group spending or income by one field and see a bar per row.
- I can narrow a report with the same filters as the search.
- I can open the transactions behind any row.
- I can compare the two homes, or see what one home cost by category.

## Rules

[Reports](../planning/feature-scope.md#reports).

## Not included

- Spreading an amount over its period, a chart of the total balance per month, saved reports, exporting a report, two group-by fields and AI analysis (later versions)
- Budgets (later versions)

## Done when

- [ ] Transfers and debt transactions are in no total; a fee counts as an expense in Commission
- [ ] A refund lowers the expense of its category
- [ ] Every total is in the main currency, each transaction converted with its own stored rate
- [ ] Each total and row shows the previous period of the same length, and "all time" shows none
- [ ] Group by category shows parents, and a parent row opens to show its children
- [ ] Group by tag or person counts a transaction in full under each, shows no shares, and says why
- [ ] Group by item shows a total quantity only when every line of the row shares one comparable unit
- [ ] Corrections are a fourth line at the top, shown only when there are any
- [ ] Opening a row shows exactly the transactions that make up its amount
- [ ] A report over a year of data opens without a visible wait

## Tables released

None. Nothing is stored for reports.
