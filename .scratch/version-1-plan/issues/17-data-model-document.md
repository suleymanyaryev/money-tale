# Write the data model document

Type: task
Status: resolved
Blocked by: 02, 15, 16

## Question

Write `docs/planning/data-model.md`: every version 1 table with its columns, types and relations, the reason for each non-obvious choice, and the room left for later versions. The user reviews it.

From "Room for later versions": its answer holds the rules every version 1 table follows (a table per kind, link tables, created and changed times, text codes, fixed ids for built-in categories, `settings` for the device and `data_settings` for the data) and the table of what each later feature adds. Use both as they stand.

From "Write the feature scope document": the field table under "The parts of a transaction" in `docs/planning/feature-scope.md` is the list of what a transaction holds; the data model links back to that document instead of repeating rules.

## Answer

Done on 2026-12-20. `docs/planning/data-model.md` is written from the resolved tickets and `docs/planning/feature-scope.md`. The user's review is still to come; changes from it go straight into the document.

What the document holds: the storage rules for every table, 19 data tables plus the existing `settings` and `app_meta` with every column and type, the rules that code must keep because the database keeps none, a starting list of indexes, and what each later feature adds.

Choices made while writing, which no ticket had fixed. Each is open to the user's review:

- The amount is signed (minus is money out of the wallet). The refund mark and the direction of a debt are that sign and have no column of their own.
- A transfer has no table. Its two halves and its fee share a random `transfer_id`.
- Quantity, size and rate are `real`; money is always an integer.
- Units are one table: the built-in measures are rows with fixed ids, like the built-in categories.
- `import_id` is on transactions and also on wallets, items, products, people, events, tags and shops, so removing an import knows what it created. Categories have none.
- The receipt header stores its event, people and tags as well as date, wallet and shop ("Room for later versions" over "Transaction shape"). The header discount is not stored.
- Rows of `receipt_photos` are in the backup; the images are not.
- Every table that is not a link table has `created_at` and `updated_at`.

The user accepted every choice above on 2026-12-20. The reason for the signed amount is in `docs/adr/0004-the-amount-is-signed.md`.

Changed with the user on 2026-12-20: quantity and size are whole thousandths, not `real`, because quantities are added up and compared; the rate stays `real`, the only such column.
