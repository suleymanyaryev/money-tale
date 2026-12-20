# Room for later versions

Type: grilling
Status: resolved
Blocked by: 02, 03, 04, 05, 06, 07, 08

## Question

For each later feature, which tables and columns will it add, and does any table released in version 1 have to change?

Features: sync between devices, events, budgets, recurring entries. Sketch only as far as needed to answer the question. Anything that would force a change is fixed in the version 1 model now.

From "Wallets, transfers, exchange and corrections": wallet kinds and automatic rate fetching were left out of version 1 and would only add a column or a table.

From "Products, quantity, units and price history": Barcode, shop article number and a brand list are left out of version 1 and would only add columns or a table.

From "People and debts": due dates, reminders, interest, repayment schedules and separate loans per person are left out; check that each only adds columns or a table.

From "Categories": left out are more than two levels, a hand-made order and custom icons. A category's kind is fixed once it has transactions.

From "Reports in version 1": version 1 reports need no stored field. Of the later report features only saved reports need a new table; spreading over a period, the balance chart, two group-by fields and export are worked out from existing data.

From "Backup and restore": the backup file carries a format version and lists rows per table, so a later table or column is added to the file without breaking old files. Settings split into data settings (restored) and device settings (kept, with the last backup date).

From "Receipt scanning": a transaction gains an optional printed text. A receipt can have several photos, kept outside rows and referenced by id, so they need their own rows. Products gain no barcode. The "keep receipt photos" setting and the API key are device settings.

From "MoneyLover import": a transaction gains an optional reference to the import that made it, and each import is a row of its own (file name, date run, date range). The import's kept choices (tag table, category rules, pairs) stay on the device and are not synced data.

## Answer

Resolved with the user on 2026-12-20, over two rounds. The user accepted every recommended default; the table names for settings were corrected after the user asked about them. The reasons for link tables, two settings tables and the day order are in `docs/adr/0003-version-1-tables-are-shaped-for-sync.md`. The terms Data setting, Device setting, Budget and Recurring entry are in `GLOSSARY.md`.

No later feature changes a version 1 table. Each adds tables or columns. The rules below are the ones version 1 must follow so that this stays true.

### Rules for every version 1 table

- Item, product, person, event, tag and shop are each a table of their own. There is no shared "labels" table.
- A field that holds any number of values (people and tags, on a transaction and on a receipt header) is a link table with one row per pair and its own id. It is never a list in a text column: sync replaces such a column whole when two devices change it.
- Every transaction stores the time it was created and the time it was last changed. The order within a day comes from the created time. Receipt lines store a position number, the order on the paper.
- Fixed choices are short text codes (`expense`, `income`). Yes-or-no values are 0 and 1.
- A delete removes the row. There is no "deleted" mark and no bin; the backup is the undo.
- Ids are random and made on the device. The four built-in categories (Transfer, Debt, Correction, Commission) have fixed ids, the same on every device and in every backup.
- The main currency is chosen at first start and locked once any transaction exists, because every transaction stores its rate to it. Changing it later would be a recalculation and needs no column.
- Settings are two tables. The existing `settings` table stays as it is and holds what belongs to one device: the theme (already stored there), the API key, "keep receipt photos", backup reminder days, the last backup date and the import's kept choices. A new `data_settings` table holds the data settings: the main currency. (The user's own rates are a table of their own.) `settings` cannot be renamed, and keeping it for the device needs no migration.

### Sync

- Sync is for one person's devices. Nothing is reserved for a second user: no owner and no "who entered it" column. The owner is set when rows are copied to the synced tables.
- When sync is switched on, the first device uploads its data. Every later device downloads a safety backup and then replaces its own data with the synced data. Nothing is merged.
- The same name created on two devices while offline stays as two rows. The app shows them as duplicates and the existing merge action fixes it. Wallets gain a merge action then; it adds no column.
- `data_settings` gets a synced twin like every data table. `settings` never syncs.

### Events

- Later the event gains one budget amount with its currency and an optional note. The event page is computed from the event's transactions.
- A budget per category inside an event would be a new table.

### Budgets

- A budget is a row of its own: one category or none (all spending), an amount in the main currency per month, a first month and an optional last month. A parent category's budget counts its children. Spending against it is computed.
- A budget on a tag or a person would add a column to the budget table.

### Recurring entries

- A recurring entry is a stored template: the transaction's fields, "every N days, weeks or months", a start and an optional end. On its date it proposes the transaction and the user confirms it. It never saves silently.
- A confirmed transaction stores an optional reference to the recurring entry that proposed it, as it does for its import. That is one new optional column on a transaction.

### Small left-out features

| Feature | What it adds |
|---|---|
| Wallet kinds | a column on a wallet |
| Fetched rates | a "source" column on a rate |
| Barcode, shop article number | columns on a product |
| Brand list | a table and a column on a product |
| Due date, separate loans per person | columns on a transaction |
| Reminders, interest, repayment schedules | their own tables |
| Categories deeper than two levels | nothing; the parent column allows it and only the rule changes |
| Hand-made category order | a position column |
| Custom icons | an image kept outside rows, like photos |
| Saved reports | a table |
| Time of day on a transaction | a column |
| A photo on a transaction with no receipt | an optional column on the photo row |
