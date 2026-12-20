# 15. MoneyLover import

**Goal:** the whole old history is in Money Tale, in the new fields and not in notes. This is the last milestone of version 1.

## Stories

- I can bring my whole MoneyLover history into the app from its export file, with an optional first and last date.
- Before anything is saved I see a preview: counts per kind, what will be created, and what could not be read.
- I check one table that says what each old hashtag becomes: an item, a person, an event, a tag, or nothing.
- I can point several old spellings at one name.
- I tick whether each text after `;` is a shop, a product or a note.
- I can change the rules that say where each old category goes.
- I pair the transfers the app could not pair, and pick the person for loans with an empty note.
- I type each wallet's real balance, and the app sets the opening balances.
- I can remove an import and run it again with my choices kept.

## Rules

[MoneyLover import](../planning/feature-scope.md#moneylover-import). The habits it reads are in [`how-i-record-transactions.md`](../old-app/how-i-record-transactions.md).

The last date of the import is set to the day before daily use started in Money Tale, so the two histories meet without overlap.

## Not included

- A general MoneyLover importer for other people's habits
- Importing from any other app or from a spreadsheet
- Keeping the untouched old note

## Done when

- [ ] The preview shows counts per kind, what will be created and what could not be read, and saves nothing
- [ ] The import cannot run while an old category has no rule
- [ ] A safety backup is downloaded before the import adds anything
- [ ] A list in a note becomes a receipt only when its amounts add up to the entry's amount
- [ ] Paired old entries become one transfer, a Commission entry beside them becomes its fee, and an unpaired one becomes a correction
- [ ] After the real balances are typed, every wallet shows its real balance
- [ ] The debt per person after the import equals the debt MoneyLover showed
- [ ] Removing an import deletes its transactions and what it created that nothing else uses, after a count and a confirmation
- [ ] Running it again proposes the same choices as last time
- [ ] The entering place, the search and the reports stay quick with the whole history imported

## Tables released

| Table | Columns |
|---|---|
| `imports` | `file_name`, `first_date`, `last_date`, `created_at`, `updated_at` |
| `transactions`, `wallets`, `items`, `products`, `people`, `events`, `tags`, `shops` (added) | `import_id` |

Device setting added: the import's kept choices.
