# A transfer is two linked transactions

Moving money between two wallets is recorded as two transactions, one out and one in, linked as one transfer and both in a built-in Transfer category. The user fills one transfer form and the app creates both; a half is never made or changed alone. This keeps one rule for every wallet: its balance is its opening balance plus its transactions, and the list, search and backup deal with one kind of row.

## Considered Options

- One transfer record with a from wallet, a to wallet and two amounts. Rejected by the user: a balance would have to be read from two kinds of record, and a transfer would need its own list, search and edit paths beside those of a transaction.

## Consequences

- The app must keep the halves equal: same date, same note and tags, equal amounts in one currency, deleted together.
- A transfer's fee is a third transaction linked to the same transfer.
- The rate of an exchange is not stored on the transfer; it is read from the two amounts.
- Reports must leave the Transfer category out of income and expense.
