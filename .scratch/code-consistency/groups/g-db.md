# db
Files read: 34 (every non-test file in `src/db`; paths below are relative to it)

`named-lists.ts` holds one shared implementation for people, tags, events and shops, so those four agree. The divergences are between it and the hand-written wallets, categories, items, products, units and rates, and between the entity files and the transaction/receipt files.

## 13 Database functions

### 13a Queries
**How it is done:** a Kysely query exported as `const …Query`: 47 exported, 17 of them functions of an argument. Columns get camelCase aliases (`items.ts:10`, `rates.ts:8`). `useLiveQuery` runs them. Writes use raw SQL strings.
**Variants:**
- Snake case reaches the features: `categoriesQuery` gives `parent_id` (`categories.ts:13`); `itemsQuery` gives `parentId` (`items.ts:10`). The two trees are the same logic with two field names.
- Order: in SQL by `name COLLATE NOCASE` for products (`products.ts:20`) and units (`units.ts:13`); by position for wallets (`wallets.ts:32`); by currency and date for rates (`rates.ts:11`); none for categories, items, people, events, tags, shops, which features sort with `Intl.Collator('tk')`. `unitsUsesQuery` (`units.ts:41`) has no order though `unitsQuery` does.
- "Uses" queries: extends the base query in `products.ts:22`; repeats its columns in people, events, tags, shops, units.
- One-off reads outside a live query: Kysely compiled by hand (`find.ts:201`, `debts.ts:60`), raw `powerSync.getOptional` (`backup.ts:113`), `readSetting(powerSync, …)` (`backup.ts:164-177`).
**Against the docs:** matches "all SQL in `src/db`"; silent on the rest.

### 13b Shape of an exported write
**How it is done:** always `powerSync.writeTransaction` (72 calls); no write is outside one. Of the 69 exported functions that open one directly, 46 are `export (async) function` and 23 are `export const x = () => powerSync.writeTransaction(…)`.
**Variants:**
- `function` in wallets (7), categories (7), products (5), units (5), rates (3).
- `const` in all of `debts.ts`, `transactions.ts`, `transfers.ts`.
- Mixed in one file: `receipts.ts` (9 const, 3 function: `:306`, `:346`, `:370`), `many-transactions.ts` (`changeMany` `:120` against 3 const), `items.ts` (`addItem` `:12` against 4), `named-lists.ts` (`addNamed` `:137` against 6), `backup.ts` (`:61` against 2).
**Against the docs:** silent.

### 13c Add and save
**How it is done (10 entities):**

| Entity | Create | Edit | Arguments of the edit | Create returns | Edit returns |
|---|---|---|---|---|---|
| wallet `wallets.ts:44` | `saveWallet`, no id | same | draft, optional `id` | id | id |
| category `categories.ts:36` | `saveCategory`, no id | same | draft, optional `id` | `{ id, kind }` | `{ id, kind }` |
| rate `rates.ts:22` | `saveRate` | same, found by currency and date | draft, no id | id | id |
| item `items.ts:12,37` | `addItem(name)` | `saveItem` | full draft with `id` | row | nothing |
| product `products.ts:39,66` | `addProduct(draft)` | `saveProduct` | `(id, Partial)` | row | nothing |
| unit, person, tag, shop | `addX(name)` | `saveX` | `{ id, name }` | row | nothing |
| event `events.ts:44,55` | `addEvent(name)` | `saveEvent` | full draft with `id` | row | nothing |
| transaction, transfer | `addX(draft)` | **`change…`** `transactions.ts:173`, `transfers.ts:126` | `(id, Partial)` | row(s) | row(s) |

`WalletDraft`, `CategoryDraft`, `RateDraft`, `ForgiveDraft`, `TransactionDraft`, `TransferDraft` are exported; `ItemDraft`, `EventDraft`, `ProductDraft` are not, and `{ id, name }` is written inline four times. `features/items/logic/item-form.ts` declares an `ItemDraft` of its own.

### 13d Name checks
**How it is done:** trim, refuse empty with "X needs a name", then `assertUnique`.
**Variants:**
- `checkedName` exists three times: `named-lists.ts:96` (exported, also refuses `_`), `products.ts:151`, `units.ts:203`. Inline copies: `wallets.ts:45`, `categories.ts:37`, `items.ts:38`.
- **One table, two rules:** adding an item uses the shared `checkedName` and refuses `_` (`items.ts:15`); `saveItem` trims inline and accepts it (`items.ts:38`). `checkItemForm` does not check `_` either; `features/lists/logic/entry-form.ts:26` does.
- `assertNameFree` exists four times with four signatures: `categories.ts:176`, `items.ts:75`, `named-lists.ts:107`, `units.ts:215`. Wallets call `assertUnique` directly (`:51`, `:219`).
- Text of the clash: `message` option in items, named-lists, units; catch and rethrow (`sayNameTaken`, `categories.ts:152,190-198`); **wallets pass none**, so the error is `wallets already has "Cash" in name`, and the wallet form and `wallet-actions.ts:59` each replace it.
- Restore passes `exceptId: row.id` in wallets, categories, items, named-lists; not in products `:132`, units `:164`.

### 13e Reading one row in a write
**How it is done:** `readX(tx, id)` = `assertExists`, `SELECT *`, `!`: categories `:128`, items `:62`, products `:185`, units `readCounted :194`, named-lists `readNamed :119`, and transaction, wallet, category in `transaction-rows.ts:32,68,79`.
**Variants:**
- Written inline: `wallets.ts:55-60,94-99,200-211`, `rates.ts:63`, `receipts.ts:373`, `receipt-rows.ts:252`. Receipts have no `readReceipt`: the select is at `receipt-rows.ts:47,176,247`.
- Two different functions named `readCategory`: `categories.ts:128` (refuses built-in) and `transaction-rows.ts:79` (refuses Transfer and archived). Active check: a separate `readActive` (`categories.ts:263`), a flag `mustBeActive` (`transaction-rows.ts:68,79`), or `assertNotArchived` (`wallets.ts:124`).
- Two exported `readSetting`: `settings.ts:4` (any key, text) and `receipt-rows.ts:33` (the open receipt, parsed). `header-uses.ts:22` has a third reader, `readOpenSetting`.

### 13f Merge
**How it is done:** `mergeX(mergedId, keepId)`, reads both, refuses the same one, collects ids, updates row by row, deletes, returns the row and the move.
**Variants of the result:** `{ row, movedIds }` categories `:316`; `{ row, move }` items `:129`, products `:109`; `{ row, moved }` named-lists `:297,375`, units `:140`. Move types: `ItemMove`, `ProductMove` private; `UnitMove`, `LinkedMove`, `ColumnMove` exported; categories have none and no `keptId`.

### 13g Delete
**How it is done:** `deleteX(id)` returns the removed row. Used-by check, then `DELETE`.
**Variants:** `deleteRate` returns `{ row, mainCurrency }` (`rates.ts:55`). Used-by check: helper `hasTransactions` (`wallets.ts:118`), helper that throws `assertNoTransactions` (`categories.ts:279`), inline `const used` (`items.ts:137`, `named-lists.ts:184`), inline `if (await …)` (`products.ts:116`, `items.ts:141`, `units.ts:148`). Transactions have no `deleteTransaction`: `deleteMany`.

### 13h Undo
**How it is done:** merge and delete share `restoreX(row, move?)`. Undo of an add or change is `undoX(result)`.
**Variants:**
- **A merge undone after rows moved on:** items `:165`, products `:145`, units `:186`, named-lists `:264,343` move back only what still has the kept entry. `restoreCategory` moves every id back unconditionally (`categories.ts:334,359`), so a transaction given another category since is overwritten.
- "Changed since" test: column by column (`transactions.ts:499`), `JSON.stringify` inline (`receipts.ts:309`), `isSame` (`many-transactions.ts:342`), two fields (`receipts.ts:378`). Four texts: "The transaction has changed since.", "The line has changed since.", "Some of the transactions have changed or gone since.", "The amount of a line has changed since the discount."
- Bring back from the archive: `unarchiveWallet` (`wallets.ts:188`) serves both undo and the button; categories have `unarchiveCategories(ids)` for undo and `bringCategoryBack(id)` for the button (`:215,229`). `archiveWallet` returns nothing, `archiveCategory` the changed ids.

### 13i Inserts, links and key-value rows
- `INSERT` of an entity: one `insertRow(tx, row)` in categories, items, products, units, named-lists, transaction-rows; **written twice inline** in `wallets.ts:85,228` and `rates.ts:48,84`; called `insertReceipt` in `receipt-rows.ts:132`. Columns listed by hand, except from the row's keys (`named-lists.ts:129`) and from the schema (`transaction-rows.ts:12`, `backup.ts:125`).
- Bringing links to a wanted set: `setLinks` (`transaction-rows.ts:41`), `difference` with `changeHeaderLinks` (`receipt-rows.ts:83,90`), `putLinksBack` (`many-transactions.ts:328`). `insertLink` exists (`transaction-rows.ts:144`), but `:59` and `receipt-rows.ts:101,206,213` insert by hand.
- Upsert of a key-value row is written four times: select then update or insert in `settings.ts:11`, `migrations.ts:79`, `data-settings.ts:30`; delete then insert in `receipt-rows.ts:38`.
- `updated_at`: every update sets it, except the position shift in `restoreWallet` (`wallets.ts:223`); the same shift in a receipt does (`receipt-rows.ts:268`).

## 8 and 10 Errors and their text
**How it is done:** a refusal is a thrown `IntegrityError`, its text shown as it is (`shared/undo/undo-actions.ts`). 123 `new IntegrityError`/`NameTakenError` in 17 files. The one other result shape is `changeMany`, which returns `{ refusals, changed }` (`many-transactions.ts:120`).
**Variants of the text**, of the 108 with a literal text:
- Whole sentence with a full stop: 57.
- Lower-case fragment, no full stop: about 40. transactions 27, transfers 6, units 3, many-transactions 3, transaction-rows 1. `transactions.ts` also has sentences (`:327,503,513`).
- Sentence without a full stop: 9. All six "… needs a name" (`wallets.ts:47`, `categories.ts:39`, `items.ts:40`, `products.ts:154`, `units.ts:206`, `named-lists.ts:99`), `data-settings.ts:21,27`, `transaction-rows.ts:165`.

The same message worded differently:
- Gone: "This no longer exists. It may have been deleted in another tab." for wallets (5 calls), rates, items, categories; "The wallet no longer exists…" from `readWallet`, and "The person/unit/product…" elsewhere; "the transaction no longer exists" (`many-transactions.ts:208`), "the transfer no longer exists" (`transfers.ts:55`).
- Archived: "An archived wallet cannot be changed. Bring it back first." (`wallets.ts:130`, `categories.ts:76`); "“X” is archived. Bring it back first." (`categories.ts:266`); "…Bring it back to use it." (`transaction-rows.ts:74,89`).
- In use: "This wallet has transactions, so it cannot be deleted." (`wallets.ts:202`); "“X” has transactions. Merge it into another … first." (5 files).
- Above zero: "A rate must be above zero." (`rates.ts:24`); "a rate must be above zero" (`transactions.ts:630`).

"“X” is in USD, and the amount is in TMT" is copied (`transfers.ts:230`, `many-transactions.ts:289`).
**Against the docs:** silent.

## 9 Naming and file conventions
- **Row types:** alias `ItemRow`, `ProductRow`, `CategoryRow`; `Database['x']` in full in wallets, units, rates, transactions, transfers, receipts.
- Object shapes are `interface`, unions and picks are `type`, throughout. Results of undoable writes are named interfaces (`DeletedRate`, `TakenOut`, `AddedIn`), but `Awaited<ReturnType<typeof forgive>>` in `debts.ts:107` and inline in `receipts.ts:370`.
- **Import order:** `@/shared/errors/integrity-error` stands above the relative imports in 10 files and among them in 7 (categories, data-settings, items, rates, transaction-rows, transactions, wallets).
- **Setting keys:** three in `setting-keys.ts`; private constants in `backup.ts:25-31`; `openKey` in `header-uses.ts:4`; `add-pane-date`, `sidebar-folded` and `theme` in callers. The docs keep `setting-keys.ts` for keys a restore forgets, so this matches.

## 12 Dates and ids
**How it is done:** ids are `crypto.randomUUID()` made in `src/db` (18 places). Times are `new Date().toISOString()`, taken once as `now` when used twice, else inline.
**Variants:** `Date.now()` plus an offset to order rows of one write (`debts.ts:81`, `transfers.ts:81,196`). `rateOn` formats a day with its own `toLocaleDateString` (`transaction-rows.ts:161`); `shared/date/calendar-date.ts` has `dayText` and `weekdayText`, neither with this format.

Files skipped: none.
