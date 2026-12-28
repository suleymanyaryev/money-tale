# 02: An amount with its code, and a count with digit groups

**What to build:** An amount joined to its currency code, with the minus shown and the plus not, is written by one function in `shared/money`. A count with digit groups is written by one function in `shared/lib`. Every amount and count reads as today. See "Small helpers" in `../spec.md`.

**Blocked by:** None (can start immediately)

**Status:** resolved

## Acceptance criteria

- [x] **The amount helper.** Beside the signed and the unsigned helper there is a third: −184,050 minor units of TMT give "−1,840.50 TMT", 184,050 give "1,840.50 TMT" with no plus, and 0 gives "0.00 TMT". It has a unit test with these three.
- [x] **Every place that joins the two into one text uses it.** No file outside `src/shared` holds `formatAmount(…)` followed by the same currency as one text, in a template string or in JSX. That covers the debts, lists, wallets and backup features and the logic, utils and components of the transactions feature, including the private amount component of the wallets feature, which keeps its red colour for a negative amount.
- [x] **What stays.** The balance at the top of the transactions list keeps its code in a smaller grey `span`. The total-check panel, the closed-receipt button and the verdict keep showing no code. The flow card keeps its own sign with no code.
- [x] **Amounts read as today.** The wallet list, the debt totals, the day card total, "1,840.50 TMT out" in the top row, the receipt line of the details and the balances of the restore dialog show the same text as before. The present tests that assert them pass without a change to what they expect.
- [x] **The count helper.** 999 gives "999" and 1204 gives "1,204". It has a unit test with these two.
- [x] **Every count uses it.** With 1,204 transactions selected, the selection pane and the selection bar say "1,204 selected", the change form says "Change 1,204", and deleting them says "1,204 transactions deleted." A backup made 1,000 days ago says "Last backup 1,000 days ago". The restore dialog shows the number of transactions with its groups. No file outside `src/shared` calls `toLocaleString`.
- [x] The tests pass in both `pnpm test` and `pnpm test:fast`.

## Notes

- `formatAmount` in `shared/money` keeps its own grouping.
- The lint rule that keeps this so is ticket 04.
- No changelog line: nothing here can be noticed.

## Answer

- **`minusOnlyAmount`** in `src/shared/money/amount-text.ts`. `signedAmount` and `unsignedAmount` are built on it, so the amount and its code are joined once.
- **`countText`** in `src/shared/lib/count-text.ts`.
- The `formatAmount` calls left outside `src/shared` show no code or style it apart. The last price and "quantity × price" in "Reads as" are two such places that the ticket does not list.
- The digit groups of "1,204 selected" and "Change 1,204" rest on the unit test of `countText`: the page tests use small numbers there.
