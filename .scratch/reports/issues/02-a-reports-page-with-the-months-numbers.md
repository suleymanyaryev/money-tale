# 02: A Reports page with the month's numbers

**What to build:** The tracer bullet. The user presses `prefix f` from any page and lands on Reports, which shows the current month: income, expense and the difference, in whole numbers of the **Main currency**, and a line for corrections when there are any. They step to the previous and the next month. No comparison, no verdict, no list and no chart yet.

Spec: `../spec.md` (Solution; Implementation Decisions, "Shape", "Numbers", "Keys", "Tabs and storage"; user stories 12 to 18, 44, 52 to 55, 58). The look: branch `prototype/reports`, layout B, the first card and the header.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Reports is in the main navigation after Debts, in the sidebar, the phone navigation and the command palette, on `prefix f` from every page
- [x] "Forgive the rest" on the Debts page is on `prefix g`. Today `prefix f` is its key and is named in the Debts commands and their test, the Debts page test, the balance line, the forgive form, the shortcuts dialog's test and story, and in the feature scope and milestone 9 where they name the key: each is changed, or named in the answer as not naming the key
- [x] The page opens on the current month. The keys that step a month on the Transactions list step it here, and the month is in the address: a refresh or a duplicated tab shows the same month, a broken value shows the current month
- [x] Stepping a month takes the place of the history entry
- [x] The card shows Income, Expense and Difference for the month, each transaction converted with its own **Rate**, summed in minor units and shown as whole numbers
- [x] A **Transfer**, an **Exchange** and a **Debt transaction** are in no number. A **Fee** counts as an expense
- [x] A **Refund** lowers the expense. A minus amount in an income category lowers the income. A line with no category counts by its sign
- [x] A **Correction** is in none of the three numbers. The line "Corrections", with its sum and the words that it is not in the numbers above, shows only when the month has one
- [x] Until the read has answered, the numbers show nothing, never zero; a late answer is tested
- [x] The rows come from one read in `src/db` and the sums from a pure function, each tested at its seam as the spec's Testing Decisions say
- [x] Stories: the card with and without corrections


## Answer

Reports is a page with its own feature, `src/features/reports`: the header with the steps, and the card of the month.

- **The read:** `reportRowsQuery(first, last)` in `src/db/reports.ts`, both days included. It leaves out every row of the categories Transfer and Debt, and joins the **Category kind**. A correction is told by its `categoryId`. It selects only what this ticket uses (date, amount, rate, category, kind) and takes no filters yet.
- **The sums:** `reportOf(rows)` in `logic/report.ts` gives `income`, `expense` (above zero), `difference` and `corrections`, which is undefined without one and 0 for corrections that cancel out.
- **The address:** `readSearch` in `logic/report-search.ts` reads `?month=2026-11`. No month, or a broken one, is the current month. `stepMonth` in `utils/step-month.ts` steps it, for the buttons and the keys, keeps the other params, and takes the place of the history entry.
- **A late answer:** the page uses `isCurrent` of `useLiveAnswer`. `useLiveQuery` would show the numbers of the month before under the new title until the read answers.
- **Whole numbers:** `formatWhole` in `shared/money/money.ts` and `signedWhole` in `shared/money/amount-text.ts`.

"Forgive the rest" is on `prefix g`: changed in the Debts commands and their test, the Debts page test, and the shortcuts dialog's test and story. These do not name the key, so they did not change: the balance line and the forgive form (their pill reads it from the command), the feature scope and milestone 9.

Beyond the criteria:

- `shiftMonth` moved from the Transactions feature to `shared/date/calendar-date.ts`, since two features use it.
- The ninth place in the phone navigation did not fit 320 px. Its words are 9 px up to a width of 360 px, and set tighter up to 400 px.
- A step can go past the current month, as on the Transactions list. The prototype stopped there.
- A number too long for a third of the card moves to a row of its own.
- The card does not say "day 18 of 31" as in the prototype: ticket 03 gives the day its words, "by day 18".
