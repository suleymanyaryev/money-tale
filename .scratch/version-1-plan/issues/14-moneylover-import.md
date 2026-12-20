# MoneyLover import

Type: grilling
Status: open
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
