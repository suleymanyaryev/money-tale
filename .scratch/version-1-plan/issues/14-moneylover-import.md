# MoneyLover import

Type: grilling
Status: resolved
Blocked by: 03, 04, 05, 06, 07, 08

## Question

How is the old history brought in, as the last step of version 1?

- The export is tab-separated UTF-16 text. How far back to import: 2026 only or everything?
- Notes become tags, quantity, unit and comment using the one-line syntax; what happens to notes that do not fit.
- Outgoing and incoming transfer pairs become one transfer; loan, collection and repayment entries become debts; `Adjust Balance` and mistake entries become corrections.
- Category mapping, tag variants cleaned or kept, checking wallet balances after import.

Already decided in "Transaction shape": lists inside old notes (medicine, large jobs) become separate transactions in a receipt; `For <period>` becomes the period field; Other Income with `#refund` becomes a refund in the original category; `Amount` and `Discount` lines in a note become the price before discount.

From "Wallets, transfers, exchange and corrections": an outgoing and incoming pair becomes the two linked halves of one transfer (not one record); a Commission entry beside a withdrawal becomes that transfer's fee; `Adjust Balance` and mistake entries become transactions in the Correction category; `$50; Exchange rate $1=18man` in a note becomes the original amount, and the rates found in notes can fill the user's rate list. The three entries of a card subscription stay as imported unless the import can recognise them.

From "Products, quantity, units and price history": `x<number> <unit>` in a note becomes quantity and unit, and `3kg pack`, `pack (40item)`, `20litr bottle` become a size. Text after `;` that is a brand may become a product; unit spellings such as `tetrepack` are merged.

From "People and debts": Loan, Debt, Debt Collection and Repayment all become debt transactions in the category Debt, with the direction from the sign. The person is taken from the note ("Payment received from Babajan"); a loan with an empty note needs the user to pick the person.

From "Categories": the answer there has the starting list and a "Where old categories go" table. Several old categories split by what the entry was (person categories, Collect Interest, Internet Bill, Other Income refunds), so the import needs a rule per old category and the user's check for the rest.

From "Receipt scanning": imported transactions have no printed text, so they do not feed scan matching; the reader still suggests from the imported items, products and categories.

## Answer

Resolved with the user on 2026-12-20, over two rounds. The user accepted every recommended default. The term Import is in `GLOSSARY.md`. What earlier tickets decided about the import (above) stands and is not repeated here.

### The shape of the import

- It takes everything in the file, with an optional "from date" and "up to date". The "up to date" keeps out entries already typed into Money Tale.
- It is a page inside the app that reads the MoneyLover file. It is not a converter to a backup file, because restore replaces everything.
- It is built around the user's own note habits, not a general MoneyLover importer.
- It adds to what is in the app. A safety backup is downloaded first, as with restore.
- Every imported transaction remembers which import made it. This is one new optional field on a transaction, and each import is a record of its own (file name, date run, date range).
- Nothing is saved before a preview: counts per kind, what will be created (wallets, categories, items, people, events, tags, shops, products), and what could not be read.

### Turning notes into fields

- **Tag table.** The app lists every hashtag in the file with its count and a proposed kind: item, person, event, tag or drop. The user checks it once. Proposals come from where the tag sits in the note and from names already in the app.
- **Variants.** In that table several old tags can point to one new name (`#beaf` to Beef, `#masters-fee` to `master-fee`). Unit spellings are merged the same way.
- **Two item tags** on one entry: the last is the item and the first is its parent item. When the first only repeats the category, the user sets it to "drop".
- **Text after `;`.** The app lists each distinct text with its count and the user ticks shop, product or note. Note is the default. A product is made only when the entry has an item.
- **Text that fits no rule** stays in the note as written. Taxi sums and ticket times are plain notes.
- **"To finish"** is set only when something required is missing or guessed: no category, a debt with no person, a list whose amounts do not add up, a transfer left unpaired, a splitting category with no matching rule, a refund with no category found.
- The untouched old note is not kept on the transaction. The MoneyLover file is the record, and an import can be run again.
- **Lists in a note** become separate transactions in a receipt. When the listed amounts do not add up to the entry's amount, it stays one transaction with the list in the note.
- Old entries are not grouped into receipts by guessing. Only lists become receipts.

### Categories, debts, refunds

- The "Where old categories go" table from "Categories" is the built-in starting rule set, shown in the preview and changeable there. An old category with no rule needs the user's choice before the import can run.
- A splitting old category (Father, Wifey, Collect Interest, Internet Bill and the like) uses rules of "old category plus a tag". An entry that matches none gets that old category's fallback.
- The import creates the new categories that are missing. This is the one exception to "categories are created only on the categories page".
- Loans with an empty note are listed in the preview for the user to pick the person.
- An Other Income entry with `#refund` becomes a refund in the expense category that the other imported entries with the same item use most.

### Money and checks

- Wallets are created from the names in the file with their currency. A wallet with the same name is reused.
- After the preview the app shows each wallet's computed balance and the user types the real balance from MoneyLover. A difference becomes the wallet's opening balance, not a correction.
- An outgoing entry pairs with an incoming one on the same day, with the wallet named in the note and a matching amount or rate. Unpaired entries are listed for pairing by hand. Left unpaired, one is imported as a correction, because a half is never created alone.
- `$1=18man` in a note fills the transaction's rate and original amount, and adds a rate to the user's rate list with the entry's date as its start, one per change.

### Running it again

- The tag table, the shop and product ticks, the category rules and the hand-made transfer pairs are kept on the device and can be downloaded as a file. A second run starts from them.
- Removing an import deletes its transactions, including edited ones, and the items, people, events, tags, shops, products and wallets it created that nothing else uses, after a count and a confirmation. Rates added to the rate list stay.
- Importing a file whose date range overlaps an import still in the app gives a warning that names the earlier import. It does not compare entry by entry.
