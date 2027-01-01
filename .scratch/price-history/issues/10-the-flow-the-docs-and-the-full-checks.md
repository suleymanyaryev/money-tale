# 10: The flow, the docs and the full checks

**What to build:** The proof that the milestone holds on the merged branch: one flow in a real browser, the rules written into the product documents, and the full checks green.

Spec: `../spec.md` (Testing Decisions, point 4; Implementation Decisions, "Documents"; Further Notes). Milestone: `docs/milestones/13-price-history.md`.

**Blocked by:** 04, 05, 06, 07, 08, 09

**Status:** resolved

- [x] One end-to-end test in Chrome, by keyboard only: enter two purchases of one item at two shops, press `prefix h` on a row, read both rows and the last, lowest and highest price, narrow to a shop and read the one row left, go Back and be on the Transactions page
- [x] `docs/planning/feature-scope.md`, "Price history", holds the rules the spec settled and it does not have yet: what a purchase is, purchases with no quantity, the "no unit" group, one group at a time and which one opens, what the three prices cover and their ties, the pickers, a parent's own purchases, how the page opens, all time only
- [x] `docs/guides/items-and-products.md`: "What to expect" says what the page does today, and "For agents" no longer says to update the guide when milestone 13 ships
- [x] `docs/code-map.md` agrees with the merged code: the prices feature, its read, the shared chart code and the shared quantity maths
- [x] Each done-when check of `docs/milestones/13-price-history.md` is followed through the merged code and the app, one by one, and what was found is written in the Answer. The boxes are left for the main session to tick
- [x] Checked again on the whole merged branch, with a search of the code: no price of two comparable units is ever on one screen; the three prices, the chart and the tags all come from exactly the rows listed; every command of the page and both `prefix h` commands are in the palette and the shortcuts dialog; nothing in the feature writes to the database, storage or a store
- [x] The last-price hint behaves as before the branch: its tests are unchanged apart from import paths
- [x] The page is looked at with `pnpm build && pnpm app:shot` in light and dark, at desktop and phone width, for an item with many purchases
- [ ] `pnpm check` passes, and `pnpm build && pnpm e2e` passes. No WebKit run and no speed step, as the spec says
- [x] No line is added to `CHANGELOG.md`: the changelog session with the user comes after this ticket

## Answer

The price history works on the merged branch, and there is now one browser test of the whole way, by keyboard only. The rules are in the product documents. No app code had to change.

- One criterion isn't met: `pnpm e2e` has one failing test, "reviews a month, a category and an item" in `e2e/reports.test.ts`. It fails on main (59eb19c0) too, 3 of 3 times. The other 69 pass.
- The cause is a real key clash on main: `prefix f` is both "Reports" and "Scan a receipt", and on the Transactions page the scan wins. So you can't open Reports from there by its key. Which key moves is for the user to decide, so nothing was changed.
- `pnpm check` passes. In an earlier run, on a busy laptop, a test that deletes 1,234 transactions passed its limit of 5 seconds, and the test after it failed with it. Neither failed in the two runs after that. Alone the slow one takes about as long on main.
- The Reports story `category-detail` passed.

### Done when, one by one

All in the built app, in Chrome, with one item typed in the quick line:

- 2 packs of 40 for 300: 3.75 TMT/item, also in `logic/price-history.test.ts`.
- Per kg, per pack and per item were three groups, one on the screen at a time, and each had its own three prices.
- A parent showed its child's purchase beside its own, each row with its item. The child's page showed "diaper > juice".
- A refund of 9 for 1 kg was in no group and not in the count line.
- 50 paid with 60 before discount: 50.00, with 60.00 struck through beside it.
- 2 kg for 10 USD at `rate:20`: 100.00 TMT/kg.
- `prefix h` opened the page from a row and from the Items page.

### Looked at closely

- Text typed in a product cell and not saved is lost with `prefix h`, and just the same with `prefix t` and `prefix w`. The fields of the item lose it with every one of them too, and with a click on another page. A click elsewhere saves a product cell, since it leaves the cell first. Only reported.
- The chart is a Tab stop between the pickers and the list, which the browser test checks.
- The count of purchases with no quantity follows the pickers and not the group.
- The pages were read at 1280 and 390 px, light and dark, with an item of about 50 purchases.

### For agents

- The test is `e2e/price-history.test.ts`. The main session made it run with no connection after this ticket, as every milestone asks. It waits for the pill of `prefix h` before it presses `h`: the command is usable only once the row is read, a moment after the arrow. The keys of receipts work the same way.
- The page takes the three prices, the chart points and the tags from the one `rows` of `priceHistoryOf`, which holds one group. The feature has no store, no storage and no write of its own. Opening a transaction goes through `goToTransaction`.
- `last-price.test.ts` is unchanged since main.
- `docs/code-map.md` already agreed with the code. That the caption and the tip name the item on a parent's page is now in `feature-scope.md`.
- `twenty-thousand.speed.ts` also presses `prefix f` for Reports. It was not run.
