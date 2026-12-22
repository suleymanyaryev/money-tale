# 12: Prove the milestone offline

**What to build:** One end-to-end test proves the milestone in a real browser, offline and by keyboard only, and the planning documents are brought in line with what was built.

Spec: `../spec.md` (Testing Decisions, point 4; Further Notes: Done-when lines, When this ships).

**Blocked by:** 05, 06, 08, 09, 11

**Status:** resolved

- [x] One Playwright test, offline and by keyboard only: create a unit and a product from the quick line; enter `potato x1.21 kg *9.62` and a sized pack; restart the browser; type the same item again and see the hint from the earlier line; move the product to another item on the Items page and see the transaction's item change
- [x] Every box under "Done when" in `docs/milestones/07-quantity-units-and-products.md` is ticked, each backed by a named test
- [x] The common list of the milestone in `docs/milestones/README.md` is checked
- [x] The released list of the schema test has `units`, `products` and the five new columns of `transactions`
- [x] The feature scope says that products are tidied on the Items page and units on the Lists page, that product and item names are unique together, that a size needs a counted unit, that the quantity is three cells with Per unit and Last, and that suggestions open in a popover
- [x] The architecture document's lines about the items and lists features name products and units, and its shared list has the measures module
- [x] `pnpm check` passes, and `pnpm build && pnpm e2e` passes

## Comments

The tests behind the "Done when" boxes:

1. `potato x1.21 kg *9.62`: `quick-line.test.ts`, "reading a price per unit > stores 11.64 and 1.21 kg for …". Also typed in the end-to-end test.
2. `x2 pack (40 item)`: `quick-line.test.ts`, "reading a quantity > gives quantity 2, unit pack and size 40 item for …", and `src/db/transactions.test.ts`, "the quantity > is stored with its unit and size, and read back by month and by id".
3. Picking a product: `quick-line.test.ts`, "what a product fills" (six tests, the last for the amount) and "reading a product > gives the product and its item …"; `cell-value.test.ts`, "the item cell" (sets a product with its item; fills a missing category and unit); `transactions-page.test.tsx`, "a product > is picked in the quick line, fills the rest but the amount, and shows wherever the row does".
4. The hint's shop: `last-price.test.ts`, "which purchase counts > is the newest at the shop of the line …" and "… is the newest anywhere, with its shop and date, when this shop has none".
5. What compares: `last-price.test.ts`, "what compares > 500 g with 1 kg", "a pack never with a kilogram" and "a kilogram never with a pack".
6. A changed usual unit: `src/db/products.test.ts`, "saving a product > changes the usual unit and size, and no transaction".
7. A move: `src/db/products.test.ts`, "moving a product to another item > gives every transaction of it the new item, and its undo the old one".
8. The measures: `src/db/migrations.test.ts`, "the built-in measures" (a new database, and one at the version before); `src/db/units.test.ts`, "renaming a unit > refuses a measure …", "merging a unit > refuses a measure on either side" and "deleting a unit > refuses a measure, also one that nothing uses …".

The common list:

- Data entered in a build of `main` was opened once by hand in this build: the rows and the balance were the same. The lasting test is the migration test.
- Phone width was only emulated (375 and 390 px in Chrome, light and dark: the list, the add pane, an item with a product, the Units tab). Nothing scrolls the page sideways.
- At 320 px every page is about 21 px too wide, on `main` as well: the bottom navigation bar with its seven names does not fit. It is not from this milestone and is left as it is.
- "opens and saves with no connection" in WebKit failed once in three whole end-to-end runs, and passed 12 times alone. A loaded machine shows the choice of theme too late for Playwright's `check()`. The same error came on `main` under load, and no code of the theme changed here.
