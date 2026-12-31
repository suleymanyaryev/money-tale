# 02: New product row

**What to build:** In the pane of an item you can add a product. "+ New product" and `prefix p` add an empty row at the bottom of its products. Enter in the name writes the product and moves the keyboard to its "Usual unit and size" cell. See "New product" in `../spec.md` (stories 26-38 and 48).

**Blocked by:** 01

**Status:** ready-for-agent

## Acceptance criteria

- [ ] **The button.** "+ New product" sits with the heading "Products of ..." and shows whether or not the item has products.
- [ ] **The key.** `prefix p` works from the list and from the pane while an item is chosen. It opens the empty row and puts the keyboard in its name. While the app is armed the `p` shows on the button.
- [ ] **Not usable** while no item is chosen or while the new item form of ticket 01 is open: `prefix p` does nothing, the palette leaves "New product" out, and the command's `run` never returns early.
- [ ] **The row** is the last row of the products, with an empty name cell labelled for a new product. With no products yet the table shows with only this row.
- [ ] **Enter writes.** With Cola chosen: `prefix p`, type `Pepsi 0.5l`, Enter. The product is written under Cola with no unit and no size, by the existing add of a product. Its row shows among the products and the empty row is gone.
- [ ] **The keyboard moves** to the "Usual unit and size" cell of the new product once its row is there. Nothing that holds the focus is unmounted in between.
- [ ] **Leaving with a name** (Tab or a click elsewhere) writes the product too, and the keyboard stays where the user put it.
- [ ] **Escape, or leaving it empty,** removes the row and writes nothing. After Escape the keyboard stays in the pane.
- [ ] **A blocked name** keeps the row and the typed text with the reason under it: the name of another product or of an item, in any letter case. Editing the text clears the reason.
- [ ] **A second Enter** while the write runs does not make a second product.
- [ ] **Whether the row is open** is interface state in a store of the feature, changed by named functions. Choosing another item closes it. `prefix p` while it is open puts the keyboard back in it and keeps the text.
- [ ] **The badge** of the item in the list counts the new product.
- [ ] **No products.** The empty text reads "No products. Add one with New product." in place of today's sentence.
- [ ] **Phone width.** The new row stacks in a narrow pane like the other product rows.
- [ ] **A product added here with no unit** takes the unit and size of its first transaction, like one made by "Create product ...". Nothing changes for this; a test shows it.
- [ ] **The comment** on the add of a product, which says it is made only by "Create product ...", is corrected.
- [ ] **Like before:** renaming a product, its unit cell, Move, Merge, Delete and their keys `v`, `m`, `x` while a product row has the keyboard; the line under the table about products in use.
- [ ] **Tests.**
  - The Items page: the button, the key from both panes, the armed pill, the command not usable in the two cases, and each criterion above.
  - The move of the keyboard to the unit cell is tested with a live query that answers late.
  - Enter and Escape of the new row are tested with the row inside its pane.
  - Real SQLite: a product added with a name and an item only then takes its usual unit from its first transaction (extend the existing test if it covers it).
- [ ] **Stories and pictures.** The products have a story with the empty row, with and without other products, also at phone width. Its `pnpm story:shot` pictures are read in both themes.
- [ ] The tests pass in both `pnpm test` and `pnpm test:fast` for the files this ticket touches.

## Notes

- Walked: with no products the table is replaced by one sentence today, so the table has to show for the new row.
- Walked: a product cell saves on blur or Enter, restores on Escape, and keeps a blocked text with the reason below. The new row's name follows that, but it adds where a cell saves.
- Walked: `p` is free on `/items`. `m`, `x` and `v` belong to the product row that has the keyboard, through the store of the focused product.
- Walked: the add of a product takes a name and an item, with the unit and size optional. The name check is in the database, across products and items.
- Walked: the old empty sentence is in the products table and the page test only, not in `e2e`.
- A product exists for a moment with a name and no unit. That is accepted.
- No changelog line: this is a spec's ticket.
