# 07: What I have

**What to build:** A third card shows how much the user has in all wallets, as a number and as an area chart of the last 12 month ends, so they see whether it grows.

Spec: `../spec.md` (Implementation Decisions, "Numbers", "Charts"; user stories 26 to 28, 49, 51). Rules: `docs/planning/feature-scope.md`, "Reports" and "Currencies and rates". The look: branch `prototype/reports`, the third card of layout B.

**Blocked by:** 02 (A Reports page with the month's numbers), 05 (Where it ends)

**Status:** resolved

- [x] The total at a month end is, for every **Wallet**, its opening balance plus its transactions up to that day, transfers and debt transactions included, converted to the **Main currency** and added
- [x] Each month end is converted with the rate of the user's list valid on that day, so changing today's rate moves no past month. A currency with no rate valid on that day is left out and named, as the Wallets page does for its total
- [x] An archived wallet counts in every month, with what it held
- [x] The card shows the 12 month ends up to the shown month. For the current month the last point is today, and the number equals the total on the Wallets page
- [x] A month before the profile's first transaction shows the opening balances
- [x] The card shows the latest total as a number and the change over the charted months
- [x] The area chart has a name, takes focus, shows the exact amount of a month on hover and by the arrow keys, and holds in light and dark
- [x] Debts are in no number of the card
- [x] The balances come from a read in `src/db` on real SQLite and the totals from a pure function, each tested at its seam
- [x] Stories: the card growing, falling, and with a currency left out

## Answer

- **The read:** `walletBalancesQuery` in `src/db/reports.ts`. One row per wallet and month in which it has a transaction, with the balance at the end of that month, and one row with no month for a wallet without transactions. It takes no dates, so a month step waits for nothing. The rates come from `ratesQuery`.
- **The sums:** `walletTotalsOf(balances, rates, { months, today })` in `logic/wallet-totals.ts` gives `points` (month, `isToday`, amount) and `missing` (currency, with the last charted month that lacks it).
- **The month ends:** `chartedMonths` in `logic/report-period.ts` gives the twelve months. `walletTotalsOf` takes any list of months: the current one is today, every other one its end.
- **The card:** `components/wallets-card.tsx`, with the chart in `wallets-chart.tsx`, loaded as the forecast is. "28,641 in all wallets, +10,241 since the end of Jan 2026", and on a past month "in all wallets at the end of Nov 2026".
- **Choosing a month:** Enter or a click on a month of the chart opens its report, as from the bars of a category (`hooks/use-month-choice.ts`, for both charts). Today's point opens the current month. The forecast shows days, so it has no month to choose.
- **On the built app** with 20,000 transactions the number equals the Wallets page, and the card has its number 188 ms after `prefix f` (one run).

Readings that the spec does not settle:

- **A transaction dated after today** counts in the point of today, whatever its month, because the Wallets page counts it. So this point is not strictly "up to that day".
- **A month that has not begun** shows the same card as the current month, up to today.
- **An archived wallet with money in it** counts here, as the ticket says, and not in the total of the Wallets page. Archiving asks for a balance of zero, so this needs a later change to one of its old transactions. Only then do the two numbers differ.
- **A currency with no rate** is named when it lacks a rate in any charted month: "USD up to May 2026, GBP not included, no rate. Add a rate". The change then also contains the jump of the month in which its rate starts. A currency whose wallets held nothing in that month is not named; the Wallets page names it also at zero.
- **Totals below zero in all twelve months** are drawn on an axis that does not reach zero. With one month above zero the axis has the zero line.
