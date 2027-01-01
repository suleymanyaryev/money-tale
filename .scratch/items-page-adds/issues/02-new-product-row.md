# 02: New product row

**What to build:** In the pane of an item you can add a product. "+ New product" and `prefix p` add an empty row at the bottom of its products. Enter in the name writes the product and moves the keyboard to its "Usual unit and size" cell. See "New product" in `../spec.md` (stories 26-38 and 48).

**Blocked by:** 01

**Status:** resolved

## Acceptance criteria

- [x] **The button.** "+ New product" sits with the heading "Products of ..." and shows whether or not the item has products.
- [x] **The key.** `prefix p` works from the list and from the pane while an item is chosen. It opens the empty row and puts the keyboard in its name. While the app is armed the `p` shows on the button.
- [x] **Not usable** while no item is chosen or while the new item form of ticket 01 is open: `prefix p` does nothing, the palette leaves "New product" out, and the command's `run` never returns early.
- [x] **The row** is the last row of the products, with an empty name cell labelled for a new product. With no products yet the table shows with only this row.
- [x] **Enter writes.** With Cola chosen: `prefix p`, type `Pepsi 0.5l`, Enter. The product is written under Cola with no unit and no size, by the existing add of a product. Its row shows among the products and the empty row is gone.
- [x] **The keyboard moves** to the "Usual unit and size" cell of the new product once its row is there. Nothing that holds the focus is unmounted in between.
- [x] **Leaving with a name** (Tab or a click elsewhere) writes the product too, and the keyboard stays where the user put it.
- [x] **Escape, or leaving it empty,** removes the row and writes nothing. After Escape the keyboard stays in the pane.
- [x] **A blocked name** keeps the row and the typed text with the reason under it: the name of another product or of an item, in any letter case. Editing the text clears the reason.
- [x] **A second Enter** while the write runs does not make a second product.
- [x] **Whether the row is open** is interface state in a store of the feature, changed by named functions. Choosing another item closes it. `prefix p` while it is open puts the keyboard back in it and keeps the text.
- [x] **The badge** of the item in the list counts the new product.
- [x] **No products.** The empty text reads "No products. Add one with New product." in place of today's sentence.
- [x] **Phone width.** The new row stacks in a narrow pane like the other product rows.
- [x] **A product added here with no unit** takes the unit and size of its first transaction, like one made by "Create product ...". Nothing changes for this; a test shows it.
- [x] **The comment** on the add of a product, which says it is made only by "Create product ...", is corrected.
- [x] **Like before:** renaming a product, its unit cell, Move, Merge, Delete and their keys `v`, `m`, `x` while a product row has the keyboard; the line under the table about products in use.
- [x] **Tests.**
  - The Items page: the button, the key from both panes, the armed pill, the command not usable in the two cases, and each criterion above.
  - The move of the keyboard to the unit cell is tested with a live query that answers late.
  - Enter and Escape of the new row are tested with the row inside its pane.
  - Real SQLite: a product added with a name and an item only then takes its usual unit from its first transaction (extend the existing test if it covers it).
- [x] **Stories and pictures.** The products have a story with the empty row, with and without other products, also at phone width. Its `pnpm story:shot` pictures are read in both themes.
- [x] The tests pass in both `pnpm test` and `pnpm test:fast` for the files this ticket touches.

## Notes

- Walked: with no products the table is replaced by one sentence today, so the table has to show for the new row.
- Walked: a product cell saves on blur or Enter, restores on Escape, and keeps a blocked text with the reason below. The new row's name follows that, but it adds where a cell saves.
- Walked: `p` is free on `/items`. `m`, `x` and `v` belong to the product row that has the keyboard, through the store of the focused product.
- Walked: the add of a product takes a name and an item, with the unit and size optional. The name check is in the database, across products and items.
- Walked: the old empty sentence is in the products table and the page test only, not in `e2e`.
- A product exists for a moment with a name and no unit. That is accepted.
- No changelog line: this is a spec's ticket.

## Answer

"+ New product" and `prefix p` open an empty row under the products of the chosen item. Enter adds the product and moves the keyboard to its unit cell. Leaving the row adds it too, and Escape drops it.

- **Escape drops a typed name too**, not only an empty row. The keyboard goes to "+ New product".
- **Asking for the next one while an add still runs** ("+ New product" clicked with a name typed) leaves an empty row, and the keyboard stays in it.
- **Switching to another window or browser tab** is not leaving the row: a half-typed name is kept and not added. The other cells still save then, as before.
- **Right after "Add item"** the products and `prefix p` come a moment later, with the new item in the list.
- **A name typed and not entered is lost** when a key that opens another page is pressed in the row, as in the other cells of the products. `prefix n` writes it.
- **A name refused after the row is gone** (you chose another item meanwhile) shows its reason in the message at the bottom.
- **A click on what is below the row** isn't lost: an empty row, or a reason, waits with moving the page until the press ends. The same goes for the unit cell.
- **Seen in the built app** in Chrome and WebKit with a throwaway test: Enter, Escape, Tab, a taken name, the next row and phone width.

### For agents

- `stores/new-product.ts` holds `open` and `requests`; `utils/new-product.ts` has `startNewProduct` and `closeNewProduct`. `chooseItem` and `startNewItem` close the row, and so does leaving the page. `addNewItem` need not: the row can't be open while the new item form is.
- `components/new-product-row.tsx` stays mounted and read-only from Enter until the live query has the product, then focuses the unit cell by its id (`usualUnitId`) and closes.
- `components/cell-input.tsx` is the input and reason that `ProductCell` and the new row share.
- `utils/press-end.ts` waits for the end of a press. Only a real browser shows the lost click, so its test is in `e2e/quantity-units-and-products.test.ts`.
- The page's tests are in `pages/new-product.test.tsx`.
