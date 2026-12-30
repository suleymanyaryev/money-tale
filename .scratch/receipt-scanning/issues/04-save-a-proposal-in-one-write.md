# 04: Save a proposal in one write

**What to build:** The database part of a scan. A proposal (a receipt header, its rows, and the names that do not exist yet) is saved in one write or not at all, each saved transaction keeps its printed text, and two questions can be asked: which printed texts a shop has with the transaction each belongs to, and whether a saved receipt has the same shop, date and printed total. No screen uses these yet; they are proven on real SQLite.

Today nothing saves a whole receipt at once: a line is added one at a time, and the first line makes the receipt. The building blocks that take a write (inserting a receipt, `insertTransaction` at a place, making new names) exist and are reused.

Spec: `../spec.md` (Tables and settings; The proposal, "Accepting"; Testing Decisions 1). Read the skill `add-an-entity` before adding to `src/db`.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] `transactions` has the column `printed_text`. It is added to the list of released columns in `src/db/schema.test.ts` in this ticket, as the spec decides, though no tag holds it yet. No other table or column is added, and no migration: a new column needs only the schema
- [x] The three places that build a whole transaction row by hand (a typed line, a transfer, a correction) give it no printed text
- [x] A backup holds `printed_text`, and a backup made before this column restores
- [x] Accepting writes the receipt, its transactions in the given order with rising positions and their printed texts, a new shop and new item names, and makes that receipt the open one, all in one write
- [x] The header is a whole `ReceiptHeader`: the event, the people, the tags and the note are saved too, and each row gets the header's people, tags and event as a line typed on that receipt does
- [x] A row follows the rules of `insertTransaction`: a row with no category is saved as "to finish", and nothing else that a scan leaves empty makes it so (no item, no quantity and no unit do not). The rate comes from the rate list of the receipt's date, the amount takes the sign of its category (minus with none), and a price before discount must be more than the amount
- [x] A row with no item is saved with no item, as a typed line is: with a category it is a finished row, with none it is "to finish"
- [x] A row with no quantity is saved without its unit and size, as a typed row is. A unit of a row was not typed, so the row's product does not take it as its usual unit
- [x] A name that exists by now is reused, not made twice
- [x] A new item name that is the name of a product by the time of the write refuses the write with the sentence of today ("A product already has this name."), and nothing is saved. Ticket 06 never proposes such a name
- [x] When a row names an item, product, category, unit, wallet or shop that has gone, or a wallet or category that was archived since, the write is refused with the sentence the user reads, and no receipt, transaction or name is left
- [x] The printed texts of a shop come with the item, product, category, unit and size of the newest transaction of each text; texts of another shop and transactions without a printed text are not returned
- [x] A saved receipt with the same shop, date and printed total is found; one that differs in any of the three is not, and a receipt with no printed total never matches
- [x] Deleting, restoring a deleted one, taking out of a receipt, adding in, and merging two items or two shops keep the printed text of a transaction. A transfer, a correction and a typed line have none. The CSV file and the screens do not show it
- [x] Integration tests on the test database cover each point above

## Answer

Built in `src/db/proposals.ts`, tested in `src/db/proposals.test.ts`:

- `acceptProposal(header, rows)` saves everything in one write and returns the id of the receipt, which is then the open one. The header is a `ReceiptHeader` and each row a `ProposedRow`; either brings the names to make in `newNames`, as other drafts do. A row's wallet, event, people and tags are its own when given, and the header's when missing.
- `printedTextsQuery(shopId)` gives one row for each spelling, newest first. It does not fold case or spaces: ticket 12 does, and of the spellings it counts as the same the first is the newest.
- `sameReceiptQuery({ shopId, date, printedTotal })` gives at most one row.

`receipts.ts` and `acceptProposal` store a new receipt with the same function, `openNewReceipt` in `receipt-rows.ts`. `insertTransaction` takes the printed text beside the place, so that no typed line can give one.

Choices that the ticket leaves open:

- Newest means entered last (`created_at`), as for the category last used with an item, not the latest date on the paper. Of two rows of one receipt saved in the same millisecond, the later one wins.
- An archived wallet in the header refuses the write also when every row has a wallet of its own.
- A proposal with no rows is refused with "A receipt needs at least one row.", since a receipt exists only while it has lines. This sentence is new.
- A rate typed on a row is kept, as `insertTransaction` does. Without one the rate is that of the list.
- The same printed total in a wallet of another currency also counts as the same receipt: the spec compares only the three.
