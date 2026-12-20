# Wallets, transfers, exchange and corrections

Type: grilling
Status: resolved

## Question

How do wallets and money movement between them work?

- Wallet kinds and fields. `Home Balance` is a spending pot topped up from `Cash TMT`: is it an ordinary wallet?
- A transfer is one record, not the old app's two entries. What does it hold when the currencies differ (both amounts, the rate)?
- Fees: a bank commission on a withdrawal is part of the transfer or a separate expense?
- Buying in another currency (a $20 subscription paid from a USD card, counted in TMT): one transaction with two amounts, replacing the old three entries?
- Which rate is used for totals in TMT: the official rate, or the user's own rate (notes show `$1=18man` and `$1=18.15man`)? Is automatic fetching of rates needed at all?
- Corrections: `Adjust Balance`, mistake expense and mistake income. Is there a "count the wallet, enter the real balance" action that creates the correction?
- Opening balances, archiving a wallet.

From "Transaction shape": for a receipt partly paid in another currency the user transfers first and records the whole receipt on one wallet, noting the real currency and rate in the note. Buying in another currency as one transaction is still open here.

## Answer

Resolved with the user on 2026-12-20. The terms Wallet, Transfer, Fee, Correction, Rate, Main currency and Original amount are in `GLOSSARY.md`. The reason a transfer is two linked transactions is in `docs/adr/0002-transfer-is-two-linked-transactions.md`.

### Wallet

- A wallet has a name, one currency, an opening balance and a position in the list. There are no wallet kinds (cash, bank card, savings) in version 1.
- The currency is locked once the wallet has a transaction.
- `Home Balance` is an ordinary wallet. The app has no special "pot" idea.
- The opening balance is a field on the wallet: the money in it before the first transaction. It is not a transaction and not income.
- A wallet's balance is its opening balance plus all its transactions. A negative balance is allowed and shown in red, never blocked.
- A wallet can be archived only at zero balance; it leaves the pickers, keeps its history and can be brought back. A wallet can be deleted only when it has no transactions.

### Transfer

- A transfer is two linked transactions: one out of the from wallet, one into the to wallet. (This replaces the "one record" wording of the question.)
- It is entered once, in one transfer form: from wallet, to wallet, amount, and for an exchange the amount in or the rate. The app creates both halves. A half is never created alone.
- The halves change only together: date, amount and note changed on one change the other, and deleting one deletes both. Both always have the same date.
- Same currency: the two amounts are always equal. Exchange: each half holds its own amount in its wallet's currency, and the rate is shown from the two amounts.
- Both halves have one built-in Transfer category, which cannot be renamed, deleted or picked for a normal transaction. The direction comes from the sign. Reports never count it as income or expense.
- The halves carry a note and tags, typed once and equal on both. They have no item, shop, person, event, refund mark, discount or period. Lending money to a person belongs to "People and debts".
- The day list shows a transfer as one line (`Cash TMT → Home Balance 520`). A list filtered to one wallet shows that wallet's half.
- A transfer can be entered during an evening session but never belongs to a receipt.

### Fee

- A bank commission is typed in a fee field inside the transfer form.
- It is saved as a third transaction: an expense in a built-in Commission category on the from wallet, linked to the same transfer and deleted with it. Its amount can be changed on its own. Reports and search see it like any expense.

### Other currencies

- Paying from a wallet in another currency is one transaction in that wallet's currency (the $20 subscription is 20 USD on `Rysgal Bank USD`), with its rate to the main currency stored on it. No transfer and no second entry.
- Any transaction can hold an optional original amount and currency, beside the amount that left or entered the wallet (gift: -900 TMT, originally $50; project: +36,300 TMT, originally $2000). This replaces `$50; Exchange rate $1=18man` in the note, also for the receipt paid in two currencies from "Transaction shape".

### Rates

- No automatic fetching in version 1: the official rate is far from the rate the user really gets. This replaces the earlier "fetched daily" decision.
- The user keeps their own rate per currency to the main currency, each with a start date. A new transaction takes the rate valid on its date, and the rate can be changed on that transaction.
- Saving an exchange transfer offers to make its rate the current one.
- A transaction keeps the rate it was saved with; changing a rate never changes old transactions.
- Reports convert each transaction with its own stored rate. The total of all wallet balances uses today's rate.

### Correction

- One action: "count the wallet". The user types the real balance and the app saves the difference as a transaction in a built-in Correction category.
- Reports show corrections as their own line, as expense or income.
- If the user later remembers what it was, they change its category and it becomes a normal transaction.
- This replaces `Adjust Balance`, Mistake expense and Mistake income.
