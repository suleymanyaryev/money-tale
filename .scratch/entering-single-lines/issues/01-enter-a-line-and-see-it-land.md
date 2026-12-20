# 01: Enter a line and see it land

**What to build:** The tracer bullet. On the Transactions page I type `/taxi 20+15+20` in the quick line and press Enter. The transaction is saved at once with the right sign and rate, shows as a row in the batch grid of the add pane, and appears in its day card in the list on the left. Every wallet balance, here and on the Wallets page, now includes its transactions. The reader in this ticket only knows an amount (a number or a sum) and `/category`; everything else comes in 02 and 03.

Spec: `../spec.md` (Screen: the list, the add pane; The batch; Tables; Database functions: Transactions, Wallets; Where the code lives). The look is variant B's add pane on the branch `prototype/entering-single-lines`; its code is not to be copied.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] The `transactions` table exists exactly as in the milestone: `date`, `wallet_id`, `amount`, `rate`, `category_id`, `item_id`, `note`, `to_finish`, `created_at`, `updated_at`, with indexes on `date`, `wallet_id`, `category_id` and `item_id`
- [ ] Adding a transaction signs the amount: plus for an income category, minus for an expense category
- [ ] It copies the rate valid on its date for the wallet's currency, `1` for a wallet in the main currency, and refuses with "No USD rate on 18 Dec" when none is valid
- [ ] It refuses a missing date, wallet or amount, and an archived or missing wallet or category
- [ ] The Transactions page at `/` replaces the placeholder: a list column and a pane; the pane opens on the add pane with the cursor in the quick line
- [ ] The add pane has "Date for all" (starting on today), "Wallet, unless changed on a line" (active wallets, with the chosen one's balance), "This batch" (lines and total out), the batch grid and the quick line
- [ ] Enter on a readable line with an amount saves it, clears the quick line, and adds a read-only row to the batch grid showing item, amount, category, wallet, note, More and the stored signed amount with currency
- [ ] The batch starts empty and holds only the lines entered since the page opened
- [ ] The list shows the current month's transactions in day cards, newest day first, rows in entering order, each with the category icon, title, amount and direction colour; the new line appears in its card
- [ ] The wallets query works out each balance as the opening balance plus its transactions; the Wallets page and the add pane show it
- [ ] Tests on real SQLite cover the sign, the rate (main currency, other currency, none valid, a later rate change leaving the row unchanged) and the balance; pure tests cover reading an amount, a sum and `/category`; a page test covers entering a line
