# 30: The palette forgets the product row

**Type:** task

**Category:** bug

**Status:** resolved

**GitHub:** #130

**Blocked by:** None

With the cursor in a product row on the Items page, the keys for Merge and Delete act on the product. The command palette, opened from the same row, seems to offer "Merge item" and "Delete item" instead.

Found while building the price history, by reading the code. Nobody has tried it in the app yet, so do that first.

## For agents

- The palette takes the focus, and a product row clears `useFocusedProduct` when it loses it.
- "Price history" had the same fault. It now remembers what had the keyboard before the palette opened: see `src/features/items/commands.ts`.

## Answer

Tried in Chrome on 2027-01-02: the palette did offer "Merge item" from a product's row.

A product's row now keeps the keyboard while the palette is open, so the palette lists "Merge product", "Delete product" (when the product is not used) and "Move product", and not "Merge item" or "Delete item". Each does what its key does.

- `src/features/items/components/product-row.tsx`: the blur is ignored while `paletteOpen`, and the row is left as the palette closes. The focus coming back takes it again.
- `src/features/items/commands.ts`: the `pricesOf` copy is gone, as "Price history" reads `focused` itself.
- After Esc the focus is on nothing in Chrome, and the pane gives it back to the row at the next key, as before.
- The palette's buttons in the sidebar and the phone's bar still list the item's commands: the click leaves the row first.
- Tests: "the palette opened from the row of a product" in `src/features/items/pages/items-page.test.tsx`.
