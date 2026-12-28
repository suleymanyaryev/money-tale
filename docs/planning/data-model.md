# Data model

Every table version 1 stores, down to columns and types, and what later versions add.

- What each feature does, and its rules, is in `docs/planning/feature-scope.md`. This document does not repeat them; it says how they are stored.
- Words in **bold** are defined in `GLOSSARY.md`. Reasons for the hard-to-reverse choices are in `docs/adr/`.
- The tables are defined in `src/db/schema.ts`, which holds the ones built so far. Each milestone adds its own.

## Why this is decided in full now

A released table or column can never be renamed or removed: PowerSync then deletes its data. Adding a table or a column is always safe. So version 1 columns are fixed here in full, and every later feature must only add.

## Rules for every table

What PowerSync allows:

- Every table is local-only, stored as `local_<name>` and queried by its plain name. The plain stored names stay free for the synced tables that come later.
- A column is `text`, `integer` or `real`. Every column can be empty. There are no foreign keys, unique rules, required columns or defaults in the database: `src/db` code keeps them.
- Every table has an `id`: one text column, added by PowerSync, never changed.

What Money Tale adds:

| Kind of value | Stored as | Example |
|---|---|---|
| Id | text, a random UUID made on the device | `3f6c...` |
| Reference to another row | text column `<name>_id` holding that row's id | `wallet_id` |
| Money | integer, whole minor units of its currency | 11.64 TMT is `1164` |
| Currency | text, ISO 4217 code | `TMT`, `USD` |
| Date | text `YYYY-MM-DD` | `2026-12-18` |
| Month | text `YYYY-MM` | `2026-10` |
| Time | text, ISO 8601 in UTC with milliseconds | `2026-12-20T18:04:11.482Z` |
| Fixed choice | text, a short code | `expense` |
| Yes or no | integer `0` or `1` | |
| Quantity, size | integer, whole thousandths | 1.21 kg is `1210` |
| Rate | real | `19.5` |

- Dates, months and times sort correctly as text.
- The list of currencies and their minor units is fixed in the app, not a table.
- Every table that holds a thing (not a link) has `created_at` and `updated_at`. Link tables have neither: a link row is made or removed, never changed.
- A delete removes the row. There is no "deleted" mark.
- A field that holds any number of values is a link table with one row per pair, never a list in a text column (`docs/adr/0003-version-1-tables-are-shaped-for-sync.md`).
- Nothing that can be worked out is stored: balances, debts, the price per unit, totals, "last used" values and usage counts.

## The tables at a glance

```
wallets ──────────────┐
categories (parent) ──┤
items (parent) ───────┤
products ── items     │
units ────────────────┤
shops ────────────────┼──< transactions >── transaction_people ── people
events ───────────────┤         │       >── transaction_tags ──── tags
imports ──────────────┤         │
                      │         └── receipts >── receipt_people ── people
                      │                │     >── receipt_tags ──── tags
                      │                └──< receipt_photos
rates    data_settings    settings    app_meta
```

| Table | Holds | In a backup |
|---|---|---|
| `wallets` | the user's wallets | yes |
| `categories` | the category tree and the four built-in categories | yes |
| `items` | things bought, one optional parent | yes |
| `products` | exact things under an item | yes |
| `units` | the built-in measures and the user's counted units | yes |
| `people` | people, groups and organisations | yes |
| `events` | named occasions | yes |
| `tags` | free labels | yes |
| `shops` | shop names | yes |
| `rates` | the user's own rates | yes |
| `transactions` | every movement of money | yes |
| `transaction_people` | which people a transaction has | yes |
| `transaction_tags` | which tags a transaction has | yes |
| `receipts` | receipt headers | yes |
| `receipt_people` | which people a receipt header has | yes |
| `receipt_tags` | which tags a receipt header has | yes |
| `receipt_photos` | one row per kept photo; the image is outside the table | rows yes, images no |
| `imports` | one row per MoneyLover import | yes |
| `data_settings` | **Data settings** | yes |
| `settings` | **Device settings** (exists today) | no |
| `app_meta` | facts about this database, such as its version (exists today) | no |

## Transactions

One row is one **Transaction**. A transfer half, a fee, a debt transaction and a correction are all rows of this table.

The columns are one table, shown here in groups. Only the first group is always filled.

Always filled:

| Column | Type | Meaning |
|---|---|---|
| `date` | text | the day, no time of day |
| `wallet_id` | text | the wallet the money left or entered |
| `amount` | integer | the amount really paid, in the wallet's currency, signed: minus is money out of the wallet, plus is money in |
| `rate` | real | main currency per one unit of the wallet's currency, as it was when saved; `1` in a main currency wallet |
| `created_at` | text | time |
| `updated_at` | text | time |

What it was:

| Column | Type | Meaning |
|---|---|---|
| `category_id` | text | empty only while "to finish" |
| `item_id` | text | optional |
| `product_id` | text | optional; then `item_id` is that product's item |
| `event_id` | text | optional |
| `shop_id` | text | optional |
| `note` | text | free text |
| `to_finish` | integer | `1` while the line is marked "to finish" |

How much was bought:

| Column | Type | Meaning |
|---|---|---|
| `quantity` | integer | optional; thousandths |
| `unit_id` | text | optional; what the quantity is in |
| `size_quantity` | integer | optional; how much is inside one counted unit, in thousandths |
| `size_unit_id` | text | optional; what the size is in |

Money details:

| Column | Type | Meaning |
|---|---|---|
| `rate_typed` | integer | `1` when the user typed `rate`; `0` or empty when it came from the rate list |
| `price_before_discount` | integer | optional; signed like `amount` |
| `original_amount` | integer | optional; minor units of `original_currency`, signed like `amount` |
| `original_currency` | text | optional; filled together with `original_amount`, and never the wallet's currency |
| `period_start` | text | optional month; filled together with `period_end` |
| `period_end` | text | optional month; equal to `period_start` for one month |

What it belongs to:

| Column | Type | Meaning |
|---|---|---|
| `receipt_id` | text | optional; the receipt this line belongs to |
| `position` | integer | the line's place in its receipt; empty outside a receipt |
| `transfer_id` | text | optional; the same value on the two halves of a transfer and on its fee |
| `import_id` | text | optional; the import that made this row |
| `printed_text` | text | optional; the **Printed text** a scan read for this line |

People and tags are in `transaction_people` and `transaction_tags`.

Choices that are not obvious:

- **The amount is signed, and nothing else stores the direction.** A wallet's balance is its opening balance plus the sum of `amount`, with no look at the category. An expense is minus and an income is plus. A **Refund** is a plus amount in an expense category, so the refund mark the user sets is stored as the sign and has no column. The direction of a debt transaction, a transfer half and a correction is the sign too. With a separate mark or direction column, two stored facts could disagree. See `docs/adr/0004-the-amount-is-signed.md`.
- `src/db` keeps the sign and the category in step: an income category never holds a minus amount; a category's kind cannot change once it has transactions; a merge is within one kind.
- **`rate` is on every row**, also `1`, so reports multiply without asking which wallet it was.
- **The price per unit is not stored.** It is `amount` divided by `quantity`.
- **Quantity and size are whole thousandths.** Quantities are added up in reports and compared in the scan check, and decimal numbers drift when added (0.1 + 0.2). Three decimals cover a gram of a kilogram and a millilitre of a litre.
- **A rate is the only `real` value, here and in `rates`.** A rate is never added or compared; it multiplies an integer amount once and the result is rounded to whole minor units. A whole-number rate would need a fixed precision for ever, which cuts rates worked out from two amounts and very weak currencies.
- **`transfer_id` has no table behind it.** It is a random id shared by the rows of one transfer. Which row is which is read from what they already hold: the half with a minus amount is the "from" side, the half with a plus amount is the "to" side, and the row in Commission is the fee. A transfers table would repeat the wallets, amounts and date (`docs/adr/0002-transfer-is-two-linked-transactions.md`).
- **A debt transaction has no column of its own.** It is a row in the built-in category Debt with exactly one row in `transaction_people`. The debt counts `original_amount` when it is filled, otherwise `amount`.
- **A receipt line is complete without its receipt.** It stores its own date, wallet, shop, event, people and tags (`docs/adr/0001-one-transaction-per-item.md`).
- **Order.** Within a day: by `created_at`. Within a receipt: by `position`. An import gives its rows rising `created_at` values in file order.
- **`to_finish` is a column** although an empty category implies it, because the user can also set it by hand on a complete line.
- **One wide table, not several one-to-one tables.** Every column here is a fact about one transaction, and an empty column already says "not filled". PowerSync stores a row as one JSON value and leaves empty columns out, so width costs nothing. A split would need a "one row per transaction" rule that the database cannot keep, several writes per save, and with sync a transaction could arrive in parts.

What a row may hold, by kind (kept by `src/db`):

| Kind | Known by | Never has |
|---|---|---|
| Ordinary | a category the user manages, or Commission picked by hand | `transfer_id` |
| Transfer half | category Transfer and a `transfer_id` | item, product, quantity, shop, event, people, discount, original amount, period, receipt, "to finish" mark, typed rate |
| Fee | category Commission and a `transfer_id` | the same as a transfer half, and no tags or note |
| Debt transaction | category Debt and exactly one person | item, product, quantity, shop, event, discount, period, receipt, refund mark, "to finish" mark, typed rate |
| Correction | category Correction | receipt, `transfer_id` |

## Receipts

One row is one **Receipt** header. A receipt exists only while it has lines.

`receipts`:

| Column | Type | Meaning |
|---|---|---|
| `date` | text | every line has this date |
| `wallet_id` | text | the header's wallet; a line may differ |
| `shop_id` | text | optional; every line has this shop |
| `event_id` | text | optional; a line may differ |
| `printed_total` | integer | optional; minor units of the header wallet's currency |
| `note` | text | optional; the receipt's own note |
| `created_at` | text | time |
| `updated_at` | text | time |

`receipt_people` and `receipt_tags` hold the header's people and tags.

- The header's values are what "changing a header value changes every line that still had the old value" compares against. They are stored on the header for that reason only; a line never reads them.
- The discount typed on a header is not stored. It is spread over the lines when typed and lives on as each line's `price_before_discount`.
- Which receipt is open in the entering place is not stored here. It is interface state on the device.

`receipt_photos`:

| Column | Type | Meaning |
|---|---|---|
| `receipt_id` | text | the receipt the photo belongs to |
| `position` | integer | order of the shots of one long receipt |
| `created_at` | text | time |

- The image is kept on the device outside the database, under the row's `id`. A row whose image is missing shows no photo.
- The backup holds these rows and not the images, so the separate photo archive can be put back beside a restored backup.

## Link tables

Each has its own `id` and one row per pair.

| Table | Columns (all text) |
|---|---|
| `transaction_people` | `transaction_id`, `person_id` |
| `transaction_tags` | `transaction_id`, `tag_id` |
| `receipt_people` | `receipt_id`, `person_id` |
| `receipt_tags` | `receipt_id`, `tag_id` |

- A pair is stored once. `src/db` keeps that.
- Deleting a transaction or a receipt deletes its link rows in the same database transaction.
- Both halves of a transfer carry the same tag rows.

## Wallets

| Column | Type | Meaning |
|---|---|---|
| `name` | text | |
| `currency` | text | locked once the wallet has a transaction |
| `opening_balance` | integer | the money in it before its first transaction; signed |
| `position` | integer | the user's order in the list |
| `archived` | integer | `1` when archived |
| `import_id` | text | optional; the import that created it |
| `created_at` | text | time |
| `updated_at` | text | time |

The balance is `opening_balance` plus the sum of the wallet's `amount` values. It is never stored: with sync, a stored balance changed on two devices would keep only one device's number.

## Categories

| Column | Type | Meaning |
|---|---|---|
| `name` | text | |
| `kind` | text | `expense` or `income`; empty for Transfer, Debt and Correction |
| `parent_id` | text | empty for a top-level category |
| `icon` | text | the name of an icon from the app's set |
| `color` | text | the name of a colour from the app's set; filled on top-level categories only |
| `archived` | integer | `1` when archived |
| `created_at` | text | time |
| `updated_at` | text | time |

- A child stores its own `kind`, equal to its parent's, so a report by kind needs no walk up the tree.
- The four **Built-in categories** are rows with fixed ids, the same on every device and in every backup: `transfer`, `debt`, `correction`, `commission`. A built-in category is known by its id; there is no "built-in" column. Commission has kind `expense`.
- The starting list is ordinary rows with random ids, created at first start.
- Icons and colours are names, not images or colour values, so the app can redraw them in both themes.
- Categories have no `import_id`: removing an import leaves the categories it created.

## Items, products and units

`items`:

| Column | Type | Meaning |
|---|---|---|
| `name` | text | |
| `parent_id` | text | optional; one level only |
| `import_id` | text | optional |
| `created_at` | text | time |
| `updated_at` | text | time |

`products`:

| Column | Type | Meaning |
|---|---|---|
| `name` | text | includes the brand |
| `item_id` | text | the one item it belongs to |
| `unit_id` | text | optional; its usual unit |
| `size_quantity` | integer | optional; its usual size, in thousandths |
| `size_unit_id` | text | optional |
| `import_id` | text | optional |
| `created_at` | text | time |
| `updated_at` | text | time |

`units`:

| Column | Type | Meaning |
|---|---|---|
| `name` | text | `kg`, `pack` |
| `created_at` | text | time |
| `updated_at` | text | time |

- A product's unit and size are defaults for the next entry only. Each transaction stores its own.
- Moving a product to another item rewrites `item_id` on every transaction of that product, so a transaction's item and product never disagree.
- The built-in measures are rows with fixed ids: `kg`, `g`, `l`, `ml`, `m`, `m2`. How they convert (1000 g in a kg) is fixed in the app. Every other row is a counted unit the user made. One table for both means `unit_id` is one plain reference.
- What picking an item fills in (the category and unit last used with it) is read from its latest transaction, not stored on the item.

## People, events, tags and shops

`people`, `tags` and `shops` have the same columns:

| Column | Type | Meaning |
|---|---|---|
| `name` | text | |
| `import_id` | text | optional |
| `created_at` | text | time |
| `updated_at` | text | time |

`events` has those and two more:

| Column | Type | Meaning |
|---|---|---|
| `start_date` | text | optional |
| `end_date` | text | optional |

They are four tables and not one "labels" table with a kind column: each kind gains its own columns later (an event its budget), and a reference then always points at one table.

A person has no mark for "single person, group or organisation". Nothing in version 1 behaves differently for them.

## Rates

| Column | Type | Meaning |
|---|---|---|
| `currency` | text | the currency the rate is for |
| `rate` | real | main currency per one unit of `currency` |
| `start_date` | text | valid from this date until the next row for the same currency |
| `created_at` | text | time |
| `updated_at` | text | time |

A new transaction copies the rate valid on its date into its own `rate`, unless a rate is typed on it, which `rate_typed` notes. Changing or deleting a row here never changes a transaction.

## Imports

| Column | Type | Meaning |
|---|---|---|
| `file_name` | text | |
| `first_date` | text | optional; the "from date" chosen |
| `last_date` | text | optional; the "up to date" chosen |
| `created_at` | text | the time it was run |
| `updated_at` | text | time |

- `import_id` on a transaction says which import made it. `import_id` on a wallet, item, product, person, event, tag or shop says which import created it, so removing the import can delete the ones nothing else uses. A plain column per table was chosen over one "created by import" table that points at rows of seven tables.
- The import's kept choices (tag table, category rules, pairs) are device settings.

## Settings

`data_settings`, `settings` and `app_meta` have the same shape: the `id` is the key, and one `value` text column holds the value.

| Table | Keys in version 1 |
|---|---|
| `data_settings` | `main_currency` |
| `settings` | theme (stored today), whether the sidebar is folded (`sidebar-folded`), the scanning endpoint (API style, base URL, key, model, effort level), keep receipt photos, the reader of the desktop app, backup reminder days, time of the last backup, "changed since the last backup", both again for the automatic backup of the desktop app (`last-automatic-backup-at`, `changed-since-automatic-backup`) and its chosen folder (`automatic-backup-folder`), the import's kept choices, unsent quick-line text, the day, wallet and open receipt last worked on |
| `app_meta` | database version and when the database was made (both stored today) |

`settings` never leaves the device and is not in a backup. `data_settings` is restored and will sync.

## Rules kept by code

The database enforces nothing, so these live in `src/db` and are tested there.

Names used once:

| Table | A name is used once |
|---|---|
| `wallets`, `people`, `events`, `tags`, `shops`, `units` | in the whole table |
| `items`, `products` | in the two tables together |
| `categories` | under the same parent; among top-level categories of the same kind; never the name of a built-in one, unless the category had it before the built-in one existed |
| `rates` | one row per currency and start date |

Names are compared without regard to upper and lower case.

Deleting:

| Row | Can be deleted when |
|---|---|
| Wallet | it has no transactions |
| Category | it has no transactions and no children; never a built-in one |
| Item | no transaction and no product uses it, and it has no children |
| Product, person, event, tag, shop, counted unit | nothing uses it |
| Built-in measure | never |
| Transfer half or fee | a half only with the other half and the fee; a fee also alone |
| Receipt | by itself when its last line is deleted or moved out |
| Import | always; it takes its transactions with it |

Merging two rows of one table rewrites every reference to the removed row, then deletes it. For people and tags, a transaction that had both keeps one link row.

Required to save a transaction: `date`, `wallet_id`, `amount` and `rate`.

## Indexes

Indexes can be added and removed at any time without losing data, so this list is a start, not a promise.

- `transactions`: `date`, `wallet_id`, `category_id`, `item_id`, `product_id`, `receipt_id`, `transfer_id`, `import_id`, and `shop_id` with `printed_text` for matching scanned lines.
- `products`: `item_id`.
- Each link table: each of its two columns.

## What later versions add

No later feature renames, removes or changes the meaning of anything above.

### Sync

- Every data table gets a synced twin under its plain stored name, with the same columns plus an owner. The rows are copied across once, in one database transaction. The `local_` tables stay, unused.
- `settings` and `app_meta` get no twin.
- Nothing is reserved now: no owner column, no "deleted" mark.
- Why the tables already fit: ids are random, so two devices never make the same one; built-in rows have fixed ids, so they are the same row everywhere; multi-value fields are link rows; balances are not stored; the order in a day is a time, not a number.

### Other features

| Feature | Adds |
|---|---|
| Event budgets and pages | columns on `events`: budget amount, its currency, a note. A budget per category inside an event: a new table |
| Budgets | a new `budgets` table: category or none, amount per month, first month, optional last month |
| Recurring entries | a new table for the templates; one optional column on `transactions` for the entry that proposed it |
| Wallet kinds | a column on `wallets` |
| Fetched rates | a "source" column on `rates` |
| Barcode, shop article number | columns on `products` |
| Brand list | a new table and a column on `products` |
| Due date, separate loans per person | columns on `transactions` |
| Reminders, interest, repayment schedules | new tables |
| Categories deeper than two levels | nothing; `parent_id` allows it and only the rule changes |
| Hand-made category order | a position column on `categories` |
| Custom icons | an image kept outside the tables, like photos |
| Saved reports | a new table |
| Time of day | a column on `transactions` |
| A photo on a transaction with no receipt | an optional `transaction_id` on `receipt_photos` |
| Spreading an amount over its period, balance chart, two group-by fields | nothing; worked out from what is stored |
| Phone quick add, photo queue | nothing new for quick add (a "to finish" transaction); a table for waiting photos |
| A password on the backup, automatic backup | nothing in the tables |
