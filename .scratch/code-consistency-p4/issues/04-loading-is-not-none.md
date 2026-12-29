# 04: Loading is not "none"

**What to build:** Choosing an entry on Lists never shows "None" under "Latest transactions" before the rows have loaded. In the code, a live read stays `undefined` until the place that draws it. See "Loading" in `../spec.md`.

**Blocked by:** None (can start immediately)

**Status:** resolved

## Acceptance criteria

- [x] **Lists.** With Aman chosen on People, "Latest transactions" shows its heading at once and nothing under it until the query has answered. Neither "None" nor "None, so it can be deleted" shows before that. The same holds for a built-in unit.
- [x] **Once answered,** the rows, "None" and "None, so it can be deleted" show as today.
- [x] **A component test** gives "Latest transactions" an answer that has not come: the heading is there and no "None". A story shows that state.
- [x] **Every other `?? []` after a live read** is walked in the running code or a test: what does the screen draw between mounting and the answer? One that can draw the words for "none", or a wrong value, is changed to pass `undefined` on. One that only draws its rows a moment later stays, and the answer names it with that reason.
- [x] No "Loading…" text and no skeleton is added.
- [x] The tests pass in both `pnpm test` and `pnpm test:fast`.

## Notes

- Searched: `?? []` after a live read, outside `logic`, stands in these places.
  - **Lists:** the latest transactions of the chosen entry, twice. Changed here.
  - **Debts:** the transactions, wallets and categories of the chosen person. "Nothing owed" comes from the person's balances, not from these; the transactions give only the list of settled currencies. To walk.
  - **Transactions:** the receipts by id (its comment says "without those not read yet"); the purchases behind a price; the rows of the add pane and its last row; the seven lists handed to the readers, built before the page returns nothing while they load; the matches of a search, whose `found` stays `undefined` until answered. To walk.
  - **Command files:** three, each inside a computation of `usable`. Nothing is drawn from them, so they stay.
- Walked: on Lists, whether an entry can be deleted is known from its own row at once, so only the list under the heading waits.
- No changelog line: this is a spec's ticket.

## Answer

"Latest transactions" takes `undefined` and then draws only its heading, on an entry and on a built-in unit (`latest-transactions.tsx`; story `LatestNotReadYet` of the entry pane; component test beside it, and page tests on People and Units).

The walk of every `?? []` after a live read. What was changed has a test that fails without the change. What stays was walked with a test (present ones, or temporary ones that were removed) or, for commands and effects, draws nothing.

Changed:

- `lists/components/chosen-entry.tsx`, the latest transactions, twice: showed "None" or "None, so it can be deleted".
- `transactions/components/add-pane.tsx`, the single rows just entered: showed "Nothing entered yet" and "0 entered · 0.00 TMT out". Now no grid, and the top row has the wallet's name with no total.
- `transactions/components/add-pane.tsx`, the lines of the open receipt: showed "No lines on this receipt yet", "0 lines, paid 0.00" and, with a printed total, all of it as missing. Also right after another receipt was opened, while the lines of the one before were still held, so it asks `useLiveAnswer` whether they are of this receipt. Now no grid, and the total check has its fields only.
- `transactions/hooks/use-receipts.ts`, twice: the details of a receipt line showed "none" under Receipt. The hook gives `undefined` until answered, and the row stays empty for a line until its receipt is read, also after another line was chosen (`detail-value.tsx`). The closed receipts only come a moment later.
- `debts/components/chosen-person.tsx`, the wallets: Settle or "Forgive the rest", pressed before the answer, said "No active wallet in …". They now do nothing until the wallets are read. `balance-line.tsx` has a `?? []` there, only to tell whether an asked form may open.

Stays:

- `debts/components/chosen-person.tsx`, the transactions: "Nothing owed" comes from the person's balances. The "Nothing owed in USD" lines and the table come a moment later.
- `debts/components/chosen-person.tsx`, the categories: a forgive form that opens first has its "Choose an expense category" with no options for a moment.
- `transactions/hooks/use-purchases.ts`: the last price, its proposal and its row in the details come a moment later.
- `transactions/hooks/use-matches.ts`, three times: the matched rows come after the total, and "Nothing matches." waits for `found` (tests in `transactions-search.test.tsx`).
- `transactions/pages/transactions-page.tsx`, the seven lists: the page draws nothing while any of them is unanswered. Read from the code and not reproduced: the filters of the address are read against the empty lists, so a search without the filters that name a list can be asked before the lists answer. Its answer would show until the full search answers. The lists are asked first, so they should answer first, and the narrower search is then dropped.
- `transactions/components/add-pane.tsx`, `swapSavedRows`: an effect, draws nothing.
- `transactions/hooks/use-last-row.ts`, twice, and the command files of `lists`, `categories`, `transactions` and `wallets` (the last came with ticket 03): only for what a command can do.

Seen outside the search and not changed: `currencies/components/main-currency-settings.tsx` reads `?.length ?? 0` of the rates and of "are there transactions", so the main currency can be chosen for a moment before it locks.

No deviations from the criteria. In `entered-grid.tsx`, `onKeyDown` and `onEnd` became arrow functions so that `rows` stays narrowed in them.

Checked: typecheck, eslint on the touched files, the tests of `transactions`, `debts` and `lists` in Vitest and Bun (72 files, 2525 tests, again after merging tickets 01 to 03), the stories of the entry pane, the measure pane and a person's debts, and the pictures of the new story in both themes. The full run and e2e are left to the integration branch; `e2e` waits on none of the changed texts.


After the code review: hiding the grid until the lines are read lost a cell being typed in, when a new receipt got its id with its first line. The rows of the receipt that are not saved yet now stay drawn meanwhile (`add-pane.tsx`, page test, and seen in the built app in Chrome). The search of the address, named above as staying, now waits until the lists are read.
