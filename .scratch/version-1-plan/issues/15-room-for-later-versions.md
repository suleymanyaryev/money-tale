# Room for later versions

Type: grilling
Status: open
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
