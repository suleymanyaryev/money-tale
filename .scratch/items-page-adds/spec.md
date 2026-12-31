# Add items and products on the Items page

Status: ready-for-agent

You can make an item, a child item and a product right on the Items page, before any transaction exists.

- "+ New" above the list (`prefix n`) opens an empty form. Pick a Parent there to make a child item.
- "+ New product" in an item's pane (`prefix p`) adds an empty row to its products.
- A unit that doesn't exist yet, typed in a product's unit cell, can be made on the spot with "Create unit".
- Why: today an item or product only appears while you type a transaction, so you can't set up Beverage > Cola > Pepsi 0.5l ahead of time.

Takes over GitHub issue #106. Settled in a grilling on 2026-12-31.

## Problem Statement

I want to set up my items and products before I shop, so that I only pick them while entering. Today I can't. An **Item** is made only by keeping an unknown name in a transaction, and a **Product** only by "Create product ..." there. So I have to enter a real purchase first and tidy up after. The Items page only renames, moves, merges and deletes.

A counted **Unit** has the same gap: it is made only on Transactions, so on a new profile I can't give a product the unit `bottle` at all.

## Solution

The Items page adds as well as tidies.

- **New item** works like "New wallet": a "+ New" button above the list and `prefix n`. Pane 2 shows an empty form with Name and Parent. Nothing is written until "Add item". The new item is then chosen.
- **A child item** is a new item with a Parent picked. There is no separate "Add child".
- **Parent is filled in** only when the chosen item is already in a family: its parent, or itself when it has children. Otherwise it starts empty.
- **New product** is an empty row at the bottom of the products of the chosen item, started by "+ New product" or `prefix p`. Enter in its name writes the product and moves the keyboard to its "Usual unit and size" cell, which saves like any other cell.
- **Create unit**: when that cell names a counted unit that doesn't exist, the reason under the cell comes with a "Create unit “bottle”" button. It makes the unit and saves the cell.
- The name rules don't change: items and products share one set of names, and an item nests one level only.

## User Stories

### New item

1. As the user, I want a "+ New" button above the list of items, so that I can add an item without a transaction.
2. As a keyboard user, I want `prefix n` to start a new item from either pane of the Items page, so that I never need the mouse.
3. As a keyboard user, I want the `n` to show on "+ New" while the app is armed, so that I can find the key.
4. As the user, I want the new item form to have Name and Parent and an "Add item" button, with the cursor in Name, so that I can type at once.
5. As the user, I want nothing written until I press "Add item" or Enter, so that an abandoned form leaves no item behind.
6. As the user, I want the new item to show in the list and be chosen after it is added, with its own form in place of the empty one and the keyboard still in Name.
7. As the user, I want the new item form to show no products and no Merge or Delete, since there is no item yet.
8. As the user, I want "New item" in the palette on every page, opening the Items page with the empty form and the keyboard in it.
9. As the user, I want to leave the new item form by choosing another item, with no Cancel and no Escape, like "New wallet".
10. As the user, I want `prefix n` pressed while the new item form is already open to keep what I typed.
11. As the user with no items at all, I want the list to read "No items yet. Add one with New, or type a line in Transactions.", so that I know both ways.

### Child item

12. As the user, I want to make a child item by picking its Parent in the new item form.
13. As the user, I want the Parent of a new item to offer every top-level item and "None (top level)", and no child item.
14. As the user who has a child item chosen, I want Parent filled in with that item's parent, so that adding Juice after Cola needs no picking.
15. As the user who has an item with children chosen, I want Parent filled in with that item.
16. As the user who has a top-level item with no children chosen, I want Parent empty, so that adding Tomato after Potato doesn't nest it.
17. As the user with no item chosen, I want Parent empty.
18. As the user, I want to clear or change a filled-in Parent before adding.
19. As the user, I want the new child to show indented under its parent in the list.
20. As the user, I want an item with children to keep its Parent disabled with the reason, like before.

### Name rules

21. As the user, I want a new item with a name another item has, in any letter case, to show "Another item already has this name." under Name and add nothing.
22. As the user, I want a new item with a name a product has to show "A product already has this name." and add nothing.
23. As the user, I want an empty name or one with `_` to show its reason under Name, like when renaming.
24. As the user, I want the typed text to stay when the add is blocked, and the error to go away when I edit.
25. As the user, I want a second Enter while the add is still running to do nothing.

### New product

26. As the user, I want a "+ New product" button with the products of the chosen item.
27. As a keyboard user, I want `prefix p` to start a new product from the list or the pane while an item is chosen, and to move the keyboard to the empty row.
28. As a keyboard user, I want the `p` to show on "+ New product" while the app is armed and an item is chosen.
29. As the user, I want `prefix p` to do nothing, and the palette to leave "New product" out, while no item is chosen or the new item form is open.
30. As the user, I want Enter in the name of the empty row to write the product under the chosen item.
31. As a keyboard user, I want the keyboard to move to the new product's "Usual unit and size" cell after Enter, so that I can type `bottle (0.5 l)` next.
32. As the user, I want leaving the row with a name typed to write the product too, like the other cells save when left.
33. As the user, I want Escape, or leaving the row empty, to remove the row and write nothing.
34. As the user, I want a taken or empty-after-trim name to keep the row and its text, with the reason under it.
35. As the user, I want the new product to count in the badge of its item in the list.
36. As the user, I want an item with no products to read "No products. Add one with New product."
37. As the user, I want the empty row gone when I choose another item.
38. As the user at phone width, I want the new row to stack like the other product rows.

### Create unit

39. As the user, I want a unit cell that names a counted unit that doesn't exist to offer "Create unit “bottle”" under its reason.
40. As the user, I want that button to make the unit and save the cell in one go, so that the product has its unit and size.
41. As a keyboard user, I want to reach the button with Tab and press it with Enter.
42. As the user, I want two missing units, as in `pack (40 item)`, offered one after the other.
43. As the user, I want a text that can't be a unit name (two words, a leading digit) to show only its reason, with no button.
44. As the user, I want the other reasons of the cell, such as "only a counted unit has a size", unchanged and without a button.
45. As the user, I want the new unit to show in the Units tab of Lists and in the suggestions on Transactions.

### After adding

46. As the user, I want a new item or product to show in the suggestions while entering, like one made there.
47. As the user, I want `pepsi 0.5l x4 20` in the **Quick line** to read the product, its item, its usual unit and its size, when all were made on the Items page.
48. As the user, I want a product added with no unit to take the unit and size of its first transaction, like one made by "Create product ...".
49. As the user, I want to delete a new product, and then its item, while no transaction uses them, with Undo, like before.
50. As the user at phone width, I want "+ New" above the list and the form as its own screen, with Back going to the list.
51. As the user with a second tab open, I want it to show the new item, product or unit without a refresh.

## Implementation Decisions

- **Reference.** New item copies the wallets feature: the `'new'` value of the chosen row, the command, the page's entry pane when opened from another page, and the form that is the pane. Use the skills `add-a-list-page` and `add-a-form`.
- **Chosen item.** The store of the chosen item takes `'new'` beside an id, and holds the parent the new form starts with. Both are set by one named function.
- **The item write.** Saving an item with no id inserts it with its parent in one write, as wallets and categories do. The name check and the nesting check run in that write. The add used while entering stays as it is.
- **The item form** serves both an item and a new one. New: the heading "New item", the button "Add item", no products, no action bar. It keeps one mounted form when the new item gets its id, so that the keyboard stays in Name.
- **Parent choices** of a new item are all top-level items. The pre-fill is a pure function of the items, the chosen id and the parent already in an open new form: the chosen item's parent, else the chosen item when it has children, else none. With the new form already open it keeps what the form has.
- **Commands.** "New item": `prefix n`, a **Page key** on Items, always usable, offered in the palette on every page. "New product": `prefix p`, a **Pane key** in both panes of Items, usable only while an item (not `'new'`) is chosen. Neither `run` returns early.
- **The new product row.** Whether the row is open is interface state in a store of the feature, so that the command can open it, and it is closed when the chosen item changes. The row's name cell follows the product cells: Enter or blur with text writes, Escape or blur while empty closes, a refusal keeps the text with the reason below.
- **Focus after the write.** The new product arrives through the live query a moment later. The keyboard goes to its unit cell when its row is there, and nothing that holds the focus is unmounted in between.
- **The product write** is the existing add with a name and an item, no unit. Its comment that says it is made only by "Create product ..." is corrected.
- **Create unit.** Reading the unit cell's text already tells an unknown unit from the other refusals. It now also gives the unknown name when that name can be a unit. The button adds the unit with the existing write and then saves the cell again. They are two writes: if the second is blocked, for example by a second missing unit, the first unit stays and the cell shows the next reason. The unit before the brackets is offered first.
- **No prefix key for "Create unit".** It finishes the cell, as submitting finishes a form, which the rule on keys exempts.
- **No schema change**, no migration, nothing new in the browser's storage.
- **Tabs.** The draft of a new item and the open product row live in memory only. A refresh, a duplicated tab or a page brought back by Back starts without them. Other tabs, sleeping tabs and tabs on the older version need nothing: they read the new rows from the live queries. A save still running when another row is chosen finishes and is not followed by choosing the new item if the user has moved on, as in wallets.
- **Texts.** Each new message is a sentence with a full stop. Search `e2e` for the two old empty texts before changing them.
- **Documents.** `docs/planning/feature-scope.md`: the Items page also adds items and products, a counted unit can be made from a product's unit cell, and the two lines that say a product or a counted unit is made only by "Create ..." and that products are only tidied there. `docs/guides/items-and-products.md`, "A full example": "Set up once" happens on the Items page, and the step that points to a new unit in the Units tab goes. `docs/code-map.md`: the line on the items feature.
- **Changelog.** This is a spec, so its tickets add no line. Proposed for the changelog session: "Items: add an item, a child item and a product on the Items page, and make a counted unit from a product's unit cell."

## Testing Decisions

A good test here acts as the user does (types, presses keys, clicks) and checks what shows and what was written, not how the parts are wired.

- **The Items page test** is the main seam: the page with its commands and panes, the database faked as it is there today. It covers stories 1 to 44: the button and both keys, armed pills, the empty form, the pre-fill, each refusal in its place with the text kept, the product row's Enter, blur and Escape, the move of the keyboard to the unit cell, and "Create unit". Prior art: the existing Items page test and the wallets page test.
- **A late answer.** The move of the keyboard to the new product's unit cell and the swap of the new form for the item's form are tested with a live query that answers late, as `CODING_STANDARDS.md` asks.
- **Keys inside the pane.** Enter and Escape of the new row are tested with the row inside its **Pane**.
- **The form's own tests** from `add-a-form`: a failure with no reason shows the form's sentence, an edit clears refusals, Save does nothing while a save runs.
- **Commands from another page:** "New item" opens Items with the form and the keyboard in pane 2. Prior art: the test of "New wallet" from another page.
- **Pure logic, unit tests:** the Parent pre-fill, and the reading of the unit cell that names the missing unit.
- **Real SQLite:** an item inserted with a parent in one write, and its refusals (name taken by an item, by a product, a parent that is a child). Adding a unit then saving a product's unit and size. Prior art: the tests of the items, products and units writes.
- **End to end, one test**, added to the quantity, units and products file: on a new profile, by keyboard alone, add Beverage, Cola under it, Pepsi 0.5l with `bottle (0.5 l)` through "Create unit", then type `pepsi 0.5l x4 20` and see the item, unit and size. It also checks that the focus is on the button after a keyboard save, and one pass at phone width. Run it in WebKit too.
- **Stories:** the item pane as a new form, the products with the empty row, and a unit cell with "Create unit", each also at phone width. Look at them with `pnpm story:shot` in both themes.

## Out of Scope

- A "new" on the Lists page, the Units tab included. A unit is made from the product's cell here.
- Undo for an add. A new item or product is deleted like any other.
- A picker or suggestions in the unit cell. It stays free text.
- `_` in product names, which items don't allow. An old mismatch.
- "Create product ..." on Transactions leaving a new item behind when the product is blocked.
- Archiving items or products. It doesn't exist.
- The glossary and the ADRs: no new term and nothing hard to undo.

## Further Notes

The open questions of issue #106, answered:

- Where "new item" sits: a button above the list and `prefix n`.
- How a child is made: a new item whose Parent is picked, pre-filled inside a family.
- New product: a row in the products table, not a form.
- A new counted unit: yes, by "Create unit" under the cell.

Its acceptance criteria map to the stories: 1 → 1-6, 11; 2 → 12-19; 3 → 13, 20; 4 → 26-31, 39-41; 5 → 21-24, 34; 6 → 46-47; 7 → 2-3, 27-28, 41; 8 → 49.

## For agents

- Today's code: the items feature has `commands.ts`, `pages/items-page.tsx`, `components/item-pane.tsx`, `item-action-bar.tsx`, `products-table.tsx`, `product-row.tsx`, `product-cell.tsx`, `logic/item-tree.ts`, `item-form.ts`, `products.ts` (`readUsualUnit`), `product-keys.ts`, `stores/chosen-item.ts`, `focused-product.ts`, `utils/product-actions.ts`.
- Writes: `src/db/items.ts` (`addItem`, `insertItem`, `saveItem`, `assertItemOrProductNameFree`), `src/db/products.ts` (`addProduct`, `saveProduct`), `src/db/units.ts` (`addUnit`). Unit name rule: `whyNotUnitName` in `src/shared/quantity/quantity.ts`.
- Wallets reference: `src/features/wallets/commands.ts`, `pages/wallets-page.tsx` (`<Panes entry={chosen === 'new' ? 2 : 1}>`), `components/wallet-form.tsx`, `new-wallet.test.tsx`. Categories has the Parent pre-fill to compare with: `src/features/categories/logic/parents.ts`.
- Keys taken on `/items`: `m`, `x`, `v`. Page-opening keys everywhere: `c d f i l s t w`, plus `b`, `u`, `?`.
- Old texts to search for in `e2e`: "No items yet", "Items are made while you type a line in Transactions.", "No products. They are made with".
- `feature-scope.md` lines to change today: 182, 198, 202, 222.
