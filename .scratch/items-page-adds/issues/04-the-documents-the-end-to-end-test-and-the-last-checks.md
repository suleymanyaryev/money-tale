# 04: The documents, the end-to-end test and the last checks

**What to build:** The product rules and the guide say what the Items page can now do, and one end-to-end test walks the whole setup on a new profile by keyboard: Beverage, Cola under it, Pepsi 0.5l with its unit and size, then a typed line that reads them. See "Documents", "Tabs" and "Testing Decisions" in `../spec.md` (stories 46, 47, 49 and 51).

**Blocked by:** 01, 02, 03

**Status:** resolved

## Acceptance criteria

- [x] **`docs/planning/feature-scope.md`, "Items, products and quantity":**
  - the story about renaming, merging and deleting also says items and products can be added on the Items page
  - the rule that a product's unit and size "change only on the Items page" still reads right
  - the rule that products are "tidied" on the Items page also names adding an item, a child item and a product there, and making a counted unit from a product's unit cell
- [x] **`docs/planning/feature-scope.md`, "People, events, tags and shops":** the sentence that a product or a counted unit is created only by "Create ..." says where else each is made now.
- [x] **`docs/guides/items-and-products.md`, "A full example":** "Set up once" is done on the Items page: the item Cola with the parent Beverage, the product Pepsi 0.5l, and `bottle (0.5 l)` in its unit cell with "Create unit". The step about a new unit in the Units tab is gone. The typed lines after it still hold.
- [x] **`docs/code-map.md`:** the line of the items feature names the adds.
- [x] **Every text that says items or products are made only while entering** is found by a search of `src`, `docs` and `e2e` and changed or named here as staying. Known today: the two empty texts of the Items page (changed by 01 and 02), the comments on the add of a product and of a unit (02 and 03), and "New ones come from the quick line." on Lists, which stays since Lists gets no "new".
- [x] **The end-to-end test,** added to the file of quantity, units and products, on a new profile and with no mouse:
  - open Items, `prefix n`, `Beverage`, Enter: Beverage is in the list
  - `prefix n`, `Cola`, Parent Beverage, Enter: Cola is under Beverage
  - `prefix p`, `Pepsi 0.5l`, Enter, then `bottle (0.5 l)`, Enter, Tab, Enter on "Create unit “bottle”": the row shows the unit and size
  - open Transactions, type `pepsi 0.5l x4 20` and enter it: the transaction has the product, the item Cola, the unit bottle and the size 0.5 l
  - back on Items: delete the product is blocked now that a transaction uses it
- [x] **In the same test or a second short one:** after a keyboard save of the new item form the focus is on a control of the pane, not on the page's body; and at phone width "+ New" opens the form as its own screen and Back returns to the list.
- [x] **A new item and product with no transactions** can be deleted with Undo, the product first and then the item. A page test or the end-to-end test shows it.
- [x] **A second tab** needs no code. Say so in the answer after checking that the list, the products and the units all come from live queries.
- [x] `pnpm check` passes on the merged branch.
- [ ] `pnpm build && pnpm e2e` and `pnpm build && pnpm e2e:webkit` pass.
- [x] **The acceptance criteria of GitHub issue #106** are each walked once in the built app and ticked in the answer.

## Notes

- Walked: `feature-scope.md` holds these sentences today in the story list and the last rule of "Items, products and quantity", and in the next-to-last rule of "People, events, tags and shops".
- Walked: the guide's step 2 points to a new unit in the Units tab, which doesn't exist, and its step 3 makes the product while typing the first purchase.
- Walked: the suggestions on Transactions come from live queries, so the typed line needs no new code.
- The changelog line is not part of this ticket. It is settled with the user in the changelog session after the last ticket, as `AGENTS.md` says. The spec holds a proposed line.

## Answer

The product rules, the guide and the code map say what the Items page can add now. Two end-to-end tests walk it: the whole setup by keyboard, and a phone one with Back, Delete and Undo.

- **Fixed on the way:** `prefix n` right after adding a child item left Parent empty until the list had the new item. It now starts in the family of the item just added.
- **Not ticked: the end-to-end runs.** One test fails in both browsers, "reviews a month, a category and an item" in `reports.test.ts`. It fails on `main` too: "Scan a receipt" took `prefix f` on Transactions, which is also the key of Reports, so Reports doesn't open. Which key moves is for the user to decide, so it was left alone. Chrome: 70 passed, 1 skipped (as always outside WebKit), 1 failed. WebKit: 71 passed, 1 failed.
- **Flaky in WebKit:** `profiles.test.ts:114` and `wallets.test.ts:123` failed in one full run, then passed 10 times out of 10 alone and in the next full run.
- **On a phone** the message with Undo covers the item's Delete for its 6 seconds, when you delete a product and then its item. The message already worked like that.
- **A second tab** needs no code: the items, products and units all come from live queries. Seen in the built app: a tab that was not refreshed showed Cola, Pepsi 0.5l with its unit, and `bottle` in the Units tab.
- **Texts that stay,** since they don't say "only" or are about entering: "New ones come from the quick line." and "... are made while you type a line in Transactions." on Lists. The Units tab shows the first one too, under a unit that may now come from the Items page.
- **All pictures of the new item form** were looked at, in both themes at 1280 and 375. Nothing was wrong.

- **After the fixes of the review,** all runs again: `pnpm check` passes (6388 unit and integration tests, 1088 story tests), `pnpm test:fast` 6388 passed. Chrome: 71 passed, 1 skipped, 1 failed. WebKit: 72 passed, 1 failed. The failure is the same test of Reports, and the two flaky ones passed.

### Issue #106, walked in the built app in Chrome and WebKit

- [x] With no transactions, Beverage is added, shows in the list and is chosen.
- [x] Cola with the parent Beverage shows under it.
- [x] Beverage can't get a parent while it has a child, and Cola isn't offered as a parent.
- [x] Pepsi 0.5l with `bottle (0.5 l)` shows in the products of Cola.
- [x] A taken name shows an error and adds nothing: `cola` as an item, `COLA` and `pepsi 0.5L` as a product. An item with the name of a product is covered by the page and database tests only.
- [x] `pepsi 0.5l x4 20` reads the product, Cola, bottle and 0.5 l.
- [x] Each add works by keyboard, and `N` and `P` show while the app is armed.
- [x] A new product and then its item can be deleted, with Undo.

### For agents

- The fix is in `src/features/items/utils/start-new-item.ts`, its test in `pages/items-page.test.tsx`.
- `prefix f` is in `src/app/sections.ts` and in `src/features/transactions/commands.ts` (`scan-receipt`, commit `60f520e7`).
