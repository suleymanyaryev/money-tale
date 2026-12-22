# One transaction per item, never item lines

A purchase of several things is recorded as several transactions, one per item, optionally grouped in a receipt. A transaction never holds item lines inside it. This keeps every amount under exactly one category, item and set of people, so reports, filters and price history read one flat list, and the keyboard multi-add makes typing a line per item fast enough.

## Considered Options

- A transaction with item lines (one total per purchase, lines beneath it). Rejected: totals per category and item would have to be read from two levels, a line could not have its own category, person or wallet without repeating the transaction's fields, and the old app's lists hidden in notes show where that leads.

## Consequences

- A receipt is only a group. Every transaction stores its own date, wallet and shop. The app keeps the date and the shop equal to the receipt's; a line can have its own wallet.
