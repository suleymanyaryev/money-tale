# The amount is signed and is the only stored direction

A transaction's amount is stored with a sign: minus is money out of the wallet, plus is money in. Nothing else stores the direction. A refund is a plus amount in an expense category, so the refund mark the user sets has no column; the direction of a debt transaction, a transfer half and a correction is the sign too. This keeps one rule for every wallet (its balance is its opening balance plus the sum of its amounts) and leaves no second stored fact that could disagree with the amount.

## Considered Options

- An unsigned amount, with the direction read from the category's kind plus a refund column and a direction column for debts, transfers and corrections. Rejected: a balance would need the category of every row, and a mark could disagree with the kind after a merge or a category change.
- A signed amount and a refund column as well. Rejected: the same fact stored twice.

## Consequences

- The code in `src/db` must keep the sign and the category in step: an income category never holds a minus amount, a category's kind is fixed once it has transactions, and a merge stays within one kind.
- The price before discount and the original amount carry the same sign as the amount.
- "Is this a refund" is a question about the sign and the category's kind, not a column to filter on.
