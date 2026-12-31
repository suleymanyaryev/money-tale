# 04: The documents, the end-to-end test and the last checks

**What to build:** The product rules and the guide say what the Items page can now do, and one end-to-end test walks the whole setup on a new profile by keyboard: Beverage, Cola under it, Pepsi 0.5l with its unit and size, then a typed line that reads them. See "Documents", "Tabs" and "Testing Decisions" in `../spec.md` (stories 46, 47, 49 and 51).

**Blocked by:** 01, 02, 03

**Status:** ready-for-agent

## Acceptance criteria

- [ ] **`docs/planning/feature-scope.md`, "Items, products and quantity":**
  - the story about renaming, merging and deleting also says items and products can be added on the Items page
  - the rule that a product's unit and size "change only on the Items page" still reads right
  - the rule that products are "tidied" on the Items page also names adding an item, a child item and a product there, and making a counted unit from a product's unit cell
- [ ] **`docs/planning/feature-scope.md`, "People, events, tags and shops":** the sentence that a product or a counted unit is created only by "Create ..." says where else each is made now.
- [ ] **`docs/guides/items-and-products.md`, "A full example":** "Set up once" is done on the Items page: the item Cola with the parent Beverage, the product Pepsi 0.5l, and `bottle (0.5 l)` in its unit cell with "Create unit". The step about a new unit in the Units tab is gone. The typed lines after it still hold.
- [ ] **`docs/code-map.md`:** the line of the items feature names the adds.
- [ ] **Every text that says items or products are made only while entering** is found by a search of `src`, `docs` and `e2e` and changed or named here as staying. Known today: the two empty texts of the Items page (changed by 01 and 02), the comments on the add of a product and of a unit (02 and 03), and "New ones come from the quick line." on Lists, which stays since Lists gets no "new".
- [ ] **The end-to-end test,** added to the file of quantity, units and products, on a new profile and with no mouse:
  - open Items, `prefix n`, `Beverage`, Enter: Beverage is in the list
  - `prefix n`, `Cola`, Parent Beverage, Enter: Cola is under Beverage
  - `prefix p`, `Pepsi 0.5l`, Enter, then `bottle (0.5 l)`, Enter, Tab, Enter on "Create unit “bottle”": the row shows the unit and size
  - open Transactions, type `pepsi 0.5l x4 20` and enter it: the transaction has the product, the item Cola, the unit bottle and the size 0.5 l
  - back on Items: delete the product is blocked now that a transaction uses it
- [ ] **In the same test or a second short one:** after a keyboard save of the new item form the focus is on a control of the pane, not on the page's body; and at phone width "+ New" opens the form as its own screen and Back returns to the list.
- [ ] **A new item and product with no transactions** can be deleted with Undo, the product first and then the item. A page test or the end-to-end test shows it.
- [ ] **A second tab** needs no code. Say so in the answer after checking that the list, the products and the units all come from live queries.
- [ ] `pnpm check` passes on the merged branch.
- [ ] `pnpm build && pnpm e2e` and `pnpm build && pnpm e2e:webkit` pass.
- [ ] **The acceptance criteria of GitHub issue #106** are each walked once in the built app and ticked in the answer.

## Notes

- Walked: `feature-scope.md` holds these sentences today in the story list and the last rule of "Items, products and quantity", and in the next-to-last rule of "People, events, tags and shops".
- Walked: the guide's step 2 points to a new unit in the Units tab, which doesn't exist, and its step 3 makes the product while typing the first purchase.
- Walked: the suggestions on Transactions come from live queries, so the typed line needs no new code.
- The changelog line is not part of this ticket. It is settled with the user in the changelog session after the last ticket, as `AGENTS.md` says. The spec holds a proposed line.
