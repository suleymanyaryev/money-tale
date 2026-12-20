# 8. Transfers and money details

**Goal:** record money moved between wallets, and the rarer facts about an amount.

## Stories

- I enter money moved between two wallets once: from wallet, to wallet, amount.
- For an exchange I add the amount that arrived or the rate.
- I can add the bank's fee to the transfer.
- I see a transfer as one line in the day list.
- I can record the amount a price was named in when it differs from what left the wallet (a gift paid as 900 TMT that was priced at $50).
- I can change the rate on one transaction.
- I can mark a transaction as a **Refund**.
- I can give a transaction a **Period**, for a salary, fee or bill paid for other months than its date.

## Rules

[Transfers and fees](../planning/feature-scope.md#transfers-and-fees), [Currencies and rates](../planning/feature-scope.md#currencies-and-rates), [Refunds and periods](../planning/feature-scope.md#refunds-and-periods), and "Debt and transfer" in [Quick line](../planning/feature-scope.md#quick-line).

The quick line now also reads `>` between two wallets, `=` and `fee:` on a transfer, `orig:`, `rate:`, `!refund` and `period:`. The "More" field holds the period, the original amount, the rate and the refund mark.

## Not included

- Debts (milestone 9)
- A report that filters by period (milestone 14)
- Recurring entries (later versions)

## Done when

- [ ] `$usd > $cash 100 = 1950 fee:5` makes two halves and a fee, shown as one row
- [ ] Changing the date, amount or note on one half changes the other, and deleting one deletes both and the fee
- [ ] A same-currency transfer always has equal amounts on both sides
- [ ] The total of all wallets does not change after a same-currency transfer without a fee
- [ ] Saving an exchange transfer offers to make its rate the current one
- [ ] A transfer is refused inside an open receipt
- [ ] `!refund` is refused with an income category, and a refund raises the wallet's balance
- [ ] `rate:19.5` on one line changes that line only

## Tables released

| Table | Columns |
|---|---|
| `transactions` (added) | `transfer_id`, `original_amount`, `original_currency`, `period_start`, `period_end` |

Built-in rows created: the categories `transfer` and `commission`.
