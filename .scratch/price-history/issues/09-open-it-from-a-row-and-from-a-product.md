# 09: Open it from a row and from a product

**What to build:** The two other ways in. On the Transactions page, `prefix h` on a row with an item opens that item's price history, narrowed to the row's product. On the Items page, `prefix h` with the cursor on a product row opens the item's page narrowed to that product.

Spec: `../spec.md` (Solution, first paragraph; Implementation Decisions, "Keys"; user stories 1 to 4, 6 to 8). Decision: `docs/adr/0005-navigation-keys-sit-behind-a-prefix.md`.

**Blocked by:** 05

**Status:** resolved

- [x] On the Transactions page, `prefix h` ("Price history") opens `/prices` for the item of the current transaction, from the list and from the details. Today `prefix h` has no command on that page
- [x] When that transaction has a product, the address has `product` set to it and the picker shows it. It never sets `shop`, also when the transaction has one
- [x] The command is not usable, and its key is not shown, when the current transaction has no item, when it is a transfer, and when no transaction is current. It is in the command palette and the shortcuts dialog
- [x] The details of a transaction with an item show a "Price history" link beside the last price, also when there is no last price to show. It does what the key does and shows the key while the app is armed
- [x] On the Items page, `prefix h` with the cursor in a product row opens the item's page with `product` set to that product. After ticket 03 it opens the page without it
- [x] Opening the page from either place pushes a history entry: Back returns to the page and the row the user came from
- [x] The row's item is used as it is: a row on a child item opens the child's page, not its parent's
- [x] Tests: the Transactions commands (a row with an item, with a product, with no item, a transfer) and the Items commands (a product row), and the link in the details

## Answer

Press `prefix h` on a transaction and you get the price history of its item, narrowed to its product when it has one. The details show a "Price history" link beside the last price. On the Items page, `prefix h` in a product row opens the page narrowed to that product. Back puts you on the row you came from.

- Every criterion holds. Back was tested with a real router on both pages, and walked in the built app, in Chrome.
- The details of any transaction with an item now have a "Last price" row. With no last price it holds only the link.
- On a phone the link goes under the last price when the two don't fit on one line.
- Back brings the list to the row, also when you came from the details: the page always starts in the list.
- If you open a purchase from the price history and then go Back twice, the list is on that purchase. The page remembers one chosen transaction, not one per Back step.
- The "Price history" button in the item's pane opens the whole item, and shows the key also while you're in a product row, where the key narrows.

### For agents

- The command is `transaction-prices` in `src/features/transactions/commands.ts`, a key of the panes `list` and `details`. It runs `utils/open-prices.ts`, which also chooses the row, since a row can have the keyboard and not be chosen. The link is `components/last-price-value.tsx`; it is no Tab stop, as the fields of the details are one.
- `use-receipt-targets.ts` is now `use-command-targets.ts`: it also gives the item and the product.
- The Items page remembers the product row in `rowForBack` of `stores/focused-product.ts`, with the entry of the browser's history it was in. Only Back to that entry starts in the row, and `utils/focus-form.ts` uses it once.
- Tests: `pages/open-prices.test.tsx` in both features, and both `commands.test.tsx`.
