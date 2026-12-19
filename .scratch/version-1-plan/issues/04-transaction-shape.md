# Transaction shape: items, note lists and grouping

Type: grilling
Status: open

## Question

What is one transaction, and how do transactions from one purchase belong together?

- Starting suggestion: a transaction never has structured item lines. Most purchases are one transaction per item; a list inside a multi-line note (medicine, takeaway dishes, taxi rides) is plain text that reports ignore. Confirm or change this against real cases: the boiler job (10300 + 570 + 1000), the medicine receipt, the taxi day.
- Transactions from one shop visit share a link. Is that link a "purchase" that exists without a scanned receipt (date, shop, wallet, total to check against), or only a receipt link added by scanning?
- Discount on a whole receipt: stored how (paid amount only, or original price too)?
- Refund: its own income transaction with `#refund`, or linked to the original?
- "For period" on salary and fees (`For 2026-october`): a field or note text?
- Time of day: is the date enough?
