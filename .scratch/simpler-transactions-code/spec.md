# Simpler transactions code

Status: ready-for-agent

Product rules: the sections "Currencies and rates", "Items, products and quantity", "The entering place", "Quick line", "Transfers and fees" and "Finding and fixing" of `docs/planning/feature-scope.md`. Tables: `docs/planning/data-model.md`, "Transactions". Code layout and import rules: `docs/architecture.md`. Decisions already made: `docs/adr/0002-transfer-is-two-linked-transactions.md`, `docs/adr/0003-version-1-tables-are-shaped-for-sync.md`, `docs/adr/0004-the-amount-is-signed.md`. Words in **bold** are defined in `GLOSSARY.md`.

## Problem Statement

The transactions feature is half of the app's source code, and I find it hard to follow. The same rule is written in two or three places, so changing one means finding them all. Some functions serve too many cases: one reads the whole **Quick line** and copies 24 values by hand, and one saves a cell in five different ways because the **Slip** pretends to be a row of the grid.

Reading it closely also turned up four bugs. An exchange can put a slightly wrong **Rate** in my list. Undoing the merge of two **Items** can overwrite a later change. A **Product** can take a **Unit** that I never typed as its usual one. A second edit to a new grid row while it is being saved can be lost or make a second transaction.

I want this fixed before daily use starts and before receipt scanning adds another way to make rows.

## Solution

The four bugs are fixed first, each with a test. Then the code is made simpler in small steps, with the app working after every one: one way to write a row, one way to delete, one rule for what a name fills in, a short quick-line reader, a slip that saves itself, a split of the largest database file, and one lookup of rates.

Two behaviours change on purpose. The app stores that a rate was typed, in place of guessing it. And a product keeps its usual **Size** when its usual unit is typed. Everything else works, reads and is stored as before.

## User Stories

### Bugs

1. As the user, I want "Make current" after an exchange to save exactly the rate I typed, so that my rate list holds 19.5 and not 19.5015.
2. As the user, I want the offer to show the same rate that it saves, so that I can trust it.
3. As the user, I want an exchange typed with both amounts to still offer the rate worked out from them, so that I need not work it out.
4. As the user, I want no offer when the exchange was at the rate my list already has, as today.
5. As the user, I want undoing the merge of two items to leave alone a transaction that I gave another item since, so that undo never loses a later change.
6. As the user, I want that undo to still bring back the merged item, its products and its other transactions.
7. As the user, I want a product to take its usual unit and size only from a line where I typed them, so that a guess never becomes the rule.
8. As the user, I want that to hold on a saved transaction as it does on a new one.
9. As the user, I want to edit a second cell of a new grid row while the first is being saved, and have both kept in one transaction, so that I can type at my own speed.
10. As the user, I want a value that was refused in a new row to stay in its cell, marked with its reason, after the row is saved, so that I do not miss it.

### Rates that were typed

11. As the user, I want a rate that I typed on a transaction to stay when I change its date, so that my own number is never replaced.
12. As the user, I want a rate that came from my list to follow the new date when I change the date.
13. As the user, I want both to hold also after I corrected my rate list, so that a transaction never looks typed when it was not.
14. As the user, I want a typed rate that happens to equal the list's to count as typed.
15. As the user, I want to clear a typed rate and get the list's rate for the date back.
16. As the user, I want a typed rate to go when the transaction moves to a wallet of another currency, because it was a rate of the old one.
17. As the user, I want the grid and the details to show `rate:` only for a rate that I typed.
18. As the user, I want changing the date of many transactions to follow the same rules.
19. As the user, I want undo to bring back both the rate and whether it was typed.
20. As the user, I want a **Backup** to hold it, and an older backup to restore as before.

### What a name fills in

21. As the user, I want `persil 3kg x1 pack 185` to keep the product's size when "pack" is its usual unit, so that I get the last price hint.
22. As the user, I want a size that I typed to win over the product's.
23. As the user, I want no size filled in when I type another unit than the product's usual one.
24. As the user, I want to remove the size of a row by editing its quantity, without it coming back.
25. As the user, I want picking an item or a product to fill in the same **Category**, unit and size as today, in the quick line, the grid and the details.
26. As the user, I want picking a name on a saved transaction to never change its category, as today.
27. As the user, I want "Reads as" to still say where each value came from.

### Nothing else changes

28. As the user, I want the quick line to read every line as it does today, with the same reasons for what it refuses.
29. As the user, I want to delete one transaction, a **Transfer** or a **Selection** and undo it, as today.
30. As the user, I want undoing the last **Line** of a **Receipt** to bring back the receipt, open if it was open, as today.
31. As the user, I want every field of the slip to save, refuse and show its reason as today, and Alt+[ and Alt+] to step its date.
32. As the user, I want a refused value to go once I set the same value in another cell, as today.
33. As the user, I want every balance, total and stored amount to stay the same.
34. As the user, I want the app to stay as quick as it is with 20,000 transactions.

### The code

35. As the developer, I want each rule of what a name fills in written once, so that I change it in one place.
36. As the developer, I want an ordinary line read by a function of its own, as a transfer is, so that I can read each from top to bottom.
37. As the developer, I want a new field of a transaction to need no copying by hand between the reading and the draft.
38. As the developer, I want one way to delete and restore, so that a transfer is not sorted out in two places.
39. As the developer, I want the saving of a cell to ask only whether the row is saved.
40. As the developer, I want the columns of a transaction listed once for writing, so that a new column cannot be forgotten in one statement.
41. As the developer, I want the queries, the row writing and the rules of transactions in separate files.
42. As the developer, I want one function that finds the rate valid on a date for the screens.

## Implementation Decisions

### Order

- The steps run in this order. They were planned as a pull request each, and went up as one: the four bugs; one way to write a transaction row, then the typed-rate mark; one way to delete; one fill rule, then the product's size as a commit of its own; the quick-line reader; the slip; the split of the database file; one rate lookup.
- Writing a row in one way comes before the typed-rate mark, so that the new column is added in one place.
- The typed-rate mark comes early so that it is there before the first real data. It is the only change to the tables.
- A refactoring step changes no behaviour, except where this spec says so.

### The four bugs

- **Exchange offer.** The reading of an exchange passes a typed rate on with the transfer, and the offer uses it for its text and for what it saves. With both amounts typed there is none, and the rate is worked out as today. The transfer still stores no rate of the exchange (ADR 0002).
- **Undo of an item merge.** The move remembers the item that was kept. Undo moves back only transactions with no product that still have that item, and only products still under it. Products and units already guard their undo this way.
- **Usual unit.** Changing a saved transaction takes the same "was filled in" mark that adding does, and a product learns nothing from a filled-in unit.
- **New grid rows.** Once a new row has been saved, a later edit of it changes the saved transaction, also while the screen does not show that yet and after the row was swapped. Swapping the row moves its refused values with it.

### The typed-rate mark

- `transactions` gets one new whole-number column, `rate_typed`: 1 when the user typed the rate, 0 or empty when it came from the list. No migration is written. There is no real data yet, and an empty value counts as not typed.
- The rules, for one and for many: a typed rate sets the mark; clearing the rate takes the list's and clears the mark; a wallet of another currency does the same; a new date looks the rate up again only when the mark is not set. Any other change leaves both as they are.
- The guess that compares the old rate with the list goes, in the database and on the screens.
- More with no `rate:` on a saved row whose rate is from the list leaves the rate as it is. Before, it looked the rate up again.
- The app makes the rows of a transfer, a correction and a forgiven debt without the mark. A rate typed later in the details of a correction, or of the expense row of a forgiven debt, is marked like any other, so that a new date does not replace it.
- Everything that puts an earlier row back, puts the mark back too.
- A backup includes the column by itself, because it takes its columns from the schema. An older file has none and restores. An older app refuses a newer file, as for any new column.
- The column is added to the list of released columns when it ships, and to the data model document.

### One way to delete

- The screens delete and restore through the functions that take many transactions. One transaction is a selection of one. The separate public functions for one transaction and for one transfer go, with the lookup of the transfer before them. The inner functions stay.
- Messages stay: "Transaction deleted.", "Transfer deleted." for one transfer, and the count for more.
- Undo unfolds the receipt of a line it brings back, for one and for many. Today only the undo of one does.
- Deleting a row that was never saved still only drops it, with no undo.
- The undo of an added row stays as it is, because it refuses when the row has changed.

### One fill rule

- One pure function takes an item or a product and what was last used, and gives the category, unit and size with the source of each. The order stays: the product's last category, then the item's; the unit and size of a product only from the product; the last unit of an item with no size; nothing archived.
- Each caller keeps only its own rule of when to fill: the quick line, a pick in the grid or the details, and a quantity typed in a cell.
- **Size with a typed unit.** When a typed unit is the usual unit of the product and no size was typed, the product's usual size is filled in. This holds in the quick line and for the first quantity of a row. Editing a quantity that is there never fills a size.

### The quick-line reader

- Reading stays in two passes: names first, then numbers, which need the currency of the wallet. The reader then hands the pieces to the reader of a transfer or to a new one for an ordinary line, debts included.
- What was read is kept as values and sources, two separate objects. The values are the draft, so nothing is copied field by field.
- The "Reads as" box shows the same rows in the same order.

### The slip

- The slip gets a save function of its own, for the header and for the discount of the whole receipt. It shares the reading of typed text with the grid, and no longer goes through the saving of a row.
- Saving a cell then has two outcomes: change a saved transaction, or fill a new row.
- A `?` deleted from More on a saved row with no category comes back with no message. A new row may not have shown its `?` yet when the text was typed, so its absence cannot be refused. The mark in the details still gives the reason.
- Which refused values go when a value changes is written as one table, for ordinary rows and transfers, in place of three functions.

### The split of the database file

- The database code of transactions becomes three files: the queries, the reading and writing of rows and their links, and the rules of adding, changing, deleting and restoring.
- The rules of adding and of changing stay two separate functions. They differ for good reasons: archived wallets and categories, debts, "to finish" and rates.
- Inserting and updating a row share one list of columns, done before the typed-rate mark. The transfers and the undo of adding to a receipt write through the same function in place of their own statements.

### One rate lookup

- One pure function gives the rate valid on a date from the rate list, in the shared money code. The Transactions, Wallets and Debts pages take today's rate from it, and the separate query for today's rates goes.
- The database keeps its own lookup, because it reads inside the write.

### Documents

- `docs/architecture.md` is updated in the step that moves a file it names. `docs/planning/feature-scope.md` gets the rule about the size with a typed unit, and the rule that a typed rate stays when the date changes.

## Testing Decisions

- A good test here checks what the user gets or what is stored: a typed line and its draft, a write and the rows after it, a key press and what the page shows. It does not check which inner function ran.
- **No new seams.** All tests sit at four that exist:
  1. The database functions on real SQLite: adding, changing, deleting, restoring, merging and undoing. Used for the undo of a merge, the usual unit, the typed-rate mark, deleting, and the split. Prior art: the tests of transactions, of many transactions, of items, products, receipts, transfers and backup.
  2. The quick-line reader, from text to reading. Used for the split of the reader, the fill rule and the size. Prior art: its own tests, about 200 cases.
  3. The cell reader, from text to change. Used for the fill rule and the slip. Prior art: its own tests, and those of the rate offer and of reading a transfer.
  4. The Transactions page, rendered with the database mocked. Used for new grid rows, refused values, the slip, and deleting with undo. Prior art: the page's tests.
- Each bug gets a test that fails before the fix.
- In a refactoring step the expectations of existing tests stay as they are. Only imports, mocks and the shape of the reading may change. Two sets of expectations change on purpose: that a typed usual unit gets no size, and those that tell a typed rate by comparing it with the list.
- A test of an inner function that goes is removed only when a test at one of the four seams covers the same case.
- `pnpm check` passes at the end of every step. `pnpm build && pnpm e2e` runs after the steps that touch deleting, the slip and new grid rows. `pnpm build && pnpm speed` runs after the last step and is compared with the numbers in the ticket of milestone 10.

## Out of Scope

- Categories with the same name (GitHub issue #33). It needs a design choice of its own.
- The narrow grid, the phone selection, the navigation bar and very long lists (GitHub issues #22, #23, #34 and #36).
- Subfolders by topic inside the transactions feature. It is worth doing after this, starting with search.
- The "do this later" flags between the stores, and how leaving a field by a command keeps its value. Nothing new of the kind is added.
- One general merge and restore for items, products, units and lists. They differ where it matters.
- A parser library or a grammar for the quick line.
- Pasted lines learning a category from the line above them. They keep reading what was known when Enter was pressed.
- An exchange with no rate in the list for its date. It is still refused.

## Further Notes

- The four bugs were found on 2026-12-24 while the code was being read for diagrams. The rate offer was checked by running the calculation: 3.33 USD at 19.5 offers 19.5015, and 1,000 TMT at 19.5 offers 19.5008. The undo of a merge and the usual unit were reproduced on SQLite. The new grid row was found by reading and has not been reproduced, so its ticket starts with a failing test. If none can be made to fail, only the refused values are fixed.
- The steps were estimated to take out about 200 lines. The app's code got about 75 longer. The gain is one place per rule, not size.
- A product can still learn a unit that was filled in earlier on a saved row, when it is picked afterwards. Nothing stores that the unit was filled in. This was left: the unit can be changed on the Items page.
- Two older problems around new rows, found on the way, are ticket 15.
- The first exchange with a currency needs a rate in the list, although no total uses the rate of a transfer. This was noticed and left.
