# Transaction shape: items, note lists and grouping

Type: grilling
Status: resolved

## Question

What is one transaction, and how do transactions from one purchase belong together?

- Starting suggestion: a transaction never has structured item lines. Most purchases are one transaction per item; a list inside a multi-line note (medicine, takeaway dishes, taxi rides) is plain text that reports ignore. Confirm or change this against real cases: the boiler job (10300 + 570 + 1000), the medicine receipt, the taxi day.
- Transactions from one shop visit share a link. Is that link a "purchase" that exists without a scanned receipt (date, shop, wallet, total to check against), or only a receipt link added by scanning?
- Discount on a whole receipt: stored how (paid amount only, or original price too)?
- Refund: its own income transaction with `#refund`, or linked to the original?
- "For period" on salary and fees (`For 2026-october`): a field or note text?
- Time of day: is the date enough?

Already decided in "Evening session and phone use": a receipt exists without scanning, as a group with shared date, wallet, shop and tags and an optional printed total; a line may override the wallet or a tag; a transaction may be saved with no category ("to finish") but never with no amount. What is left here is what a receipt stores and how an override is kept.

## Answer

Resolved with the user on 2026-12-19. The terms Transaction, Receipt, Refund and Period are in `GLOSSARY.md`. The reason for "no item lines" is in `docs/adr/0001-one-transaction-per-item.md`.

### One transaction

- A transaction is one amount, one category and at most one item. It never has item lines inside it.
- What the old app kept as a list in the note becomes separate transactions, grouped in a receipt when wanted: the boiler job is three (boiler, mounting materials, master's fee), father's medicine is one per medicine. A takeaway order is one per dish only when the dishes matter.
- A list written in a note is plain text. Reports ignore it.
- The amount field accepts a sum (`20 + 15 + 20`) and stores only the total. The sum is not kept. To keep each taxi ride, enter three transactions.
- A transaction stores a date and no time of day. Within a day the list keeps the order of entry. A travel time on a ticket stays in the note.

### Receipt

- A receipt is optional. A transaction never needs one: a spend from memory is a transaction with its own date, wallet and optional shop. A receipt of one line is never needed.
- A receipt is made only on purpose, to enter several lines under a shared header. The header holds date, wallet, shop, tags, people and event. Its printed total, its own note and (later) its photo are all optional.
- Stored by copy: every transaction stores its own date, wallet, shop, tags, people and event, and is complete without the receipt. The receipt stores the header date, wallet and shop, the printed total and its note.
- Date and shop are always the same on every line of a receipt. Wallet, tags, people and event may differ on a line; that is all an override is, and it needs no storage of its own.
- Changing a header value changes every line that still had the old value. The app keeps the copies equal.
- Lines keep the order on the paper.
- A line can be taken out of a receipt; it becomes a single transaction and keeps its date, wallet and shop. A single transaction can be added to a receipt; it takes the receipt's date and shop. A receipt with no lines left disappears.
- The total check compares the printed total with the sum of the paid amounts of the lines. There is no rule for a receipt paid in two currencies: the user transfers between wallets first, enters the whole receipt on one wallet, and writes the real currency and rate in the note.

### Discount

- A transaction stores the amount really paid, and an optional price before discount.
- On a receipt the discount is typed once, as a percent or as the paid total. The app spreads it over the lines by their share and puts the rounding leftover on the largest line.
- Balances and reports use the paid amount. The price before discount is for showing and for price history.

### Refund

- A refund is a transaction in the same category as the original, with a refund mark. It counts as money back and lowers that category's total.
- It is not linked to the original transaction. Other Income plus `#refund` is no longer used.

### Period

- A transaction has an optional period: a first month and a last month. `For 2026-october` is October to October, `2026-autumn` is September to November, the six-month contract is June to November.
- It is empty unless filled, and is on any transaction; it is used mostly for salary, fees and bills. A report can group by it.

### "To finish"

- One mark. It is set automatically when the category is missing, and can be set by hand on a complete line (for example a guessed amount).
- It can be cleared by hand only once the line has a category.
