# 02: An original amount on a line

**What to build:** A gift paid as 900 TMT was priced at $50. `orig:50usd` on a quick line stores the **Original amount** and its currency beside the paid amount. It is only a fact beside the amount: it changes neither the paid amount, nor the transaction's rate, nor any total. It shows in "Reads as", on the row in the day card and in the details, where the implied rate is shown too, and is edited in the More field and in the details.

Spec: `../spec.md` (Tables; What a row may hold; Database functions: transactions; The quick-line reader: `orig:`; The grid; The day cards; The details pane; Settled with variant A, 1; user stories 79 to 87).

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] `transactions` gets `original_amount` (whole minor units of its currency) and `original_currency`, both optional and filled together
- [ ] `/gifts @sisters 900 orig:50usd ^wife_birthday` stores 50.00 USD beside 900 TMT; the rate and the paid amount are as without it
- [ ] The currency is read without regard to capitals, and the number takes that currency's decimals (`orig:50.5usd` is 50.50 USD)
- [ ] `orig:` with no currency, an unknown currency, the wallet's own currency, a zero, a sum or a sign is unreadable with the reason; the database layer refuses the same
- [ ] The original amount is stored with the sign of the amount and turns with it when the category changes
- [ ] It works on a receipt line; a second `orig:` on a line is refused
- [ ] `orig:` no longer says it comes in milestone 8
- [ ] "Reads as" has an Original amount row; the day card row shows it among its small details
- [ ] The details pane has an Original amount row, typed as a number and a currency code with or without a space; clearing it removes both columns
- [ ] The details show the implied rate read-only, worked out from the paid and the original amount (`1 USD = 18 TMT`); nothing is stored for it
- [ ] The More cell reads and writes `orig:`; a missing `orig:` clears it
- [ ] Written back as a quick line it has `orig:`, and reads again to the same fields
- [ ] Delete and undo of a transaction keep it
- [ ] Stories: a day card row and a details pane with an original amount
