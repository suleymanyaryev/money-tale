# 4. Transactions and transfers

**Goal:** record and find everyday spending quickly.

## Scope

- Transaction list as day cards: category icon and name, tags and quantity underneath, signed amount, day total
- Wallet switcher, month tabs including Future, and an inflow, outflow and net summary
- Details pane with edit, duplicate and delete
- Quick add from one line, such as `tomato 1kg 19 @cash`
- Quantity and units: pieces, kg, g, l and ml, including `2x1l`, with price per kg or litre
- Sums as amounts: `20+15+20` saves 55 and keeps the sum as the note
- Other currencies: `6 EUR` is converted to the wallet's currency and both amounts are kept
- Category suggested from the last time the same tag was used
- Transfers between wallets, including between currencies, stored as one record
- Balance correction, for when counted cash differs from the app
- Search by tag, category, note and wallet

## Not included

- Adding several at once (milestone 5)
- Exact products (milestone 7)
- Budgets and reports

## Done when

- [ ] A purchase can be added with the one-line entry without touching the mouse
- [ ] Editing or deleting a transaction corrects every balance and total
- [ ] A USD to TMT transfer changes both wallets and is not counted as income or spending in the all-wallets view
- [ ] Changing today's rate leaves saved transactions unchanged
- [ ] The list stays smooth with 20,000 transactions
