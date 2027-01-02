# 29: Leaving Items by key loses typed text

**Type:** task

**Category:** bug

**Status:** resolved

**GitHub:** #128

**Blocked by:** None

Type in a product cell on the Items page, and before saving press a key that opens another page, such as `Ctrl+B`, then `T`. The text is gone. A click on another page saves it.

Found while building the price history, by trying it in the app. `prefix h`, `prefix t` and `prefix w` all do it, so it isn't about one key.

## For agents

- A click leaves the cell first, and the cell saves when it loses the focus. A key opens the page with the focus still in the cell.
- The item's own fields (such as Name) lose their text both ways. Decide whether that is part of this.

## Answer

Before the app opens another page, it now leaves the field that has the keyboard, so a field that saves when it is left saves as usual. This covers the prefix keys, the palette and Back, and all three such fields: a product's cells, the row of a new product, and "Reminder days" in Settings.

A text that can't be saved is dropped, and a message on the page you went to says why. That holds for a click too.

The item's own fields are left as they are: a form with a Save button drops its text when you leave.

### For agents

- `src/app/use-leave-field-before-page.ts` listens to the router's `onBeforeNavigate` and blurs `document.activeElement`, only when the path changes.
- `src/features/items/components/product-cell.tsx` calls `showMessage` with the reason when the cell is gone by the time the save answers. The unit cell gives a full sentence with `goneMessage`, since its reasons ("no unit") only read beside the cell.
- Tests: `src/app/app-shell.test.tsx` (key, Back, search part), `items-page.test.tsx` and `new-product.test.tsx` (a cell that is left and then removed), and one end-to-end test in `e2e/quantity-units-and-products.test.ts`.
