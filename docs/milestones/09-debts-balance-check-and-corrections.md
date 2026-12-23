# 9. Debts, balance check and corrections

**Goal:** know who owes what, and make the app agree with the money really in each wallet.

## Stories

- I record money lent, borrowed, got back or paid back as one kind of entry: money out to a person or money in from a person.
- I see who owes me and whom I owe, per person and per currency.
- I see the totals "owed to you" and "owed by you" beside the wallets.
- On a person's page I can settle what is left or forgive the rest.
- At the end of the evening I can count a wallet, type the real amount, and let the app record the difference.
- If I later remember what the difference was, I can turn the correction into a normal transaction.

## Rules

[Debts](../planning/feature-scope.md#debts), [Balance check and corrections](../planning/feature-scope.md#balance-check-and-corrections), and "Debt and transfer" in [Quick line](../planning/feature-scope.md#quick-line).

The quick line now also reads `/debt` with one person and a signed amount.

## Not included

- Due dates, reminders, interest, repayment schedules and separate loans per person (later versions)

## Done when

- [x] `/debt @ali -500` then `/debt @ali +200` shows that Ali owes 300
- [x] A debt line with no sign, or with no person or two people, is shown as "not saved" with the reason
- [x] A debt in USD and a debt in TMT with one person are two balances, and the totals beside the wallets convert with today's rate
- [x] A repayment in another currency lowers the debt by the original amount it settles
- [x] "Settle" proposes a repayment of exactly what is left
- [x] "Forgive the rest" brings the balance to zero and leaves the wallet unchanged
- [x] Merging two people adds their balances
- [x] Counting a wallet makes one correction for the difference, and none when the amounts agree
- [x] A minus correction can move only to an expense category, and its amount keeps its sign
- [x] A debt transaction is refused as a receipt line

## Tables released

None. A debt transaction and a correction are rows of `transactions`.

Built-in rows created: the categories `debt` and `correction`.
