# Money Tale web: milestones

Each milestone delivers one complete feature. They are built in order. Daily use starts after milestone 6, so later milestones can change based on real use.

| # | Milestone | Delivers |
|---|---|---|
| 1 | [App shell, offline and database](01-app-shell.md) | An installable app that opens without a connection |
| 2 | [Wallets and currencies](02-wallets-and-currencies.md) | Wallets, balances and exchange rates |
| 3 | [Categories and tags](03-categories-and-tags.md) | Two-level categories with icons, and tags |
| 4 | [Transactions and transfers](04-transactions-and-transfers.md) | Day-card list, details, quick add, transfers |
| 5 | [Keyboard multi-add](05-keyboard-multi-add.md) | Adding many transactions in one grid |
| 6 | [Backup and restore](06-backup-and-restore.md) | Export and import of all data. **Daily use starts here** |
| 7 | [Products and shops](07-products-and-shops.md) | Exact products and price history |
| 8 | [Receipt scanning](08-receipt-scanning.md) | Photo to checked transactions |
| 9 | [People and debts](09-people-and-debts.md) | Who owes what, with partial repayments |
| 10 | [Events](10-events.md) | Named date ranges such as a trip |
| 11 | [Reports](11-reports.md) | Spending by category, tag, event and time |
| 12 | [Budgets, recurring and CSV import](12-budgets-recurring-import.md) | Monthly limits, repeating entries, old data |

## Agreed rules

**Data**
- One transaction per bought item. A transaction never contains item lines. One kilogram of tomatoes is `Food & Beverage > Fruits & Veggies`, `#tomato`, 1 kg.
- Every transaction has one category, one wallet and any number of tags. Quantity, unit, note and product are optional.
- Items from one receipt stay separate transactions and share a receipt link, which is shown only in the details.
- Tags are general (`#milk`). A product is exact ("Milk 2.5% 1 l") and optional. Picking one fills in category, tag and unit.
- IDs are UUIDv7, created on the device.
- Amounts are stored as whole minor units (tenge, cents), never as floating-point numbers.

**Currencies**
- TMT, USD, EUR, GBP, RUB, TRY and CNY. Totals are shown in TMT by default, changeable in settings.
- Each wallet has one currency. A purchase in another currency stores both the original amount and the amount taken from the wallet.
- Each transaction keeps the rate it was saved with.

**Interface**
- Layout: `docs/layouts/index.html`. Colours and type: `docs/branding/tokens.css`.
- Expenses are red, income is green, and every amount also has a minus or plus sign.
- English only. Light and dark themes follow the system.

## Every milestone is done only when

- [ ] Everything new works by keyboard alone, and its shortcuts are listed in the command palette
- [ ] Everything new works with the network off, unless the milestone says otherwise
- [ ] It works at desktop and phone width, in light and dark
- [ ] Deleting anything can be undone
- [ ] Data from the previous milestone still opens after the update
- [ ] Unit tests cover the money logic, and one Playwright test covers the main flow offline

## Not planned for the web app yet

Sync, accounts and login, credit cards, loan interest, translations, location tracking. Sync with PowerSync comes after these milestones. The iOS and desktop apps have their own repositories and milestones.
