# People and debts

Type: grilling
Status: resolved
Blocked by: 03, 05

## Question

How are loans given, debts taken and their repayments recorded?

- The old app uses three categories (Loan, Debt Collection, Repayment) with the person in the note. What replaces them: a debt record per person with repayments against it?
- Partial repayments, repayment in another currency or of a different amount (10,000 lent, 9,950 returned), forgiving a debt.
- Do debts change wallet balances like transactions, and do they count as income and expense in reports?
- The person here is the same list as "for whom" and "from whom" on a transaction (decided in "Kinds of labels"); it also holds groups and organisations. Can a debt be with a group?

From "Wallets, transfers, exchange and corrections": a transfer never has a person, so lending is not a transfer. A wallet balance is its opening balance plus its transactions, so anything a debt does to a balance has to be a transaction. Any transaction can hold an original amount and currency, and keeps its own rate.

## Answer

Resolved with the user on 2026-12-20. The terms Debt and Debt transaction are in `GLOSSARY.md`.

### Shape

- There is no debt record. A debt transaction is a normal transaction in the built-in category Debt with exactly one person. The debt with a person is computed from these transactions and never stored. A partial repayment is just another debt transaction.
- One built-in category, Debt, neither income nor expense. Only the direction is stored: money out to the person or money in from the person. The words "lent", "got back", "borrowed" and "paid back" are worked out from the balance before the line and are not stored. One line may cross zero (owing 100 and giving 300 leaves 200 owed to the user).
- One balance per person, not per loan. The note says what each loan was for. Separate loans per person would later be one optional column.
- Fields: date, wallet, amount, direction, person, note, tags and the optional original amount and currency. No item, product, shop, event, quantity, unit, size, refund mark, discount or period. Never a receipt line.
- Any entry of the person list can have a debt: a single person, a group or an organisation.

### Currency

- The balance is kept per person per currency, in the currency of the wallet the money moved through.
- When a debt is repaid in another currency, the transaction holds the amount received in the wallet's currency and the original amount and currency it settles. The debt counts the original amount when present.
- The totals "owed to you" and "owed by you" convert other currencies with the user's current own rate, as wallet totals do. A person's balance is always shown per currency.

### Cases without a special feature

- Forgiving the rest (10,000 lent, 9,950 returned): the action "forgive the rest" on a person writes two transactions in one wallet, a debt transaction that closes the balance and an expense of the same amount with that person (an income when the user is the one forgiven). The wallet does not change. The user may also leave the rest open.
- Someone pays for the user: two lines, the amount received from the person as debt, then the expense from the same wallet. There is no "paid by a person".
- Debts from before the start: no opening debt on a person. The old loan is the first transaction and the wallet's opening balance is set so that it ends up right.

### Reports and pages

- A debt transaction changes the wallet balance and is neither income nor expense, like a transfer. Two totals stand beside the wallets: owed to you and owed by you.
- The debts list shows people whose balance is not zero. A person's page lists their debt transactions with a running balance and the other transactions for or from them, with the shortcuts "settle" (a repayment prefilled with what is left) and "forgive the rest".
- Merging two people adds their balances. A person is deleted only when unused.

### Left out of version 1

Due dates, reminders, interest, repayment schedules, separate loans per person.
