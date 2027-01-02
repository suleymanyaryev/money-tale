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

Before the app opens another page, it now leaves the field that has the keyboard, so a field that saves when it is left saves as usual. This covers the prefix keys, the palette and Back, and all three such fields: a product's cells, the row of a new product, and "Reminder days" in Settings. `Ctrl+B`, then `N` from a product's cell saves it too.

A text that can't be saved is dropped, and a message on the page you went to says why. That holds for a click too. "Reminder days" that can't be read is dropped without a message, as it is when you stay.

The item's own fields are left as they are: a form with a Save button drops its text when you leave.

One thing differs from what was agreed: the message for the unit cell is not the bare reason. Its reasons, such as "no unit", only read beside the cell, so the message is "The usual unit and size “crate” of Fanta was not saved: no unit."

### For agents

- `src/app/use-leave-field-before-page.ts` listens to the router's `onBeforeNavigate`. When the path changes it sets `isLeavingPage()` (`src/shared/ui/leaving-page.ts`) and blurs `document.activeElement`. `onResolved` clears the flag.
- The old page stays mounted until the next one is loaded, so a cell can't tell by being there. `product-cell.tsx` and `new-product-row.tsx` show the refusal with `showMessage` when `isLeavingPage()` or the input is gone.
- The palette leaves the cell as it opens, so a refusal is already beside the cell when the page goes. `src/features/items/hooks/use-shown-refusal.ts` shows it as a message then. That holds for a reason shown before a click too.
- `CellRefusal` is a sentence, or `{ reason, gone, offer? }` for a reason that only reads beside the cell. A message never has the "Create unit" button.
- `start-new-item.ts` now always blurs the field with the keyboard.
- Every field gets a blur on a path change. A slip field on Transactions (`keepsWhenLeft`) now ends its edit when you leave by key, as it does for a click.
- Tests: `src/app/app-shell.test.tsx` (key, Back, search part, with a stub field outside a `Pane`), `items-page.test.tsx` and `new-product.test.tsx` (a cell that is left, with the page removed at once or late), and one end-to-end test in `e2e/quantity-units-and-products.test.ts` with the real keys and cells.

The tab lives of `CODING_STANDARDS.md`:

- A second tab, with the same or other data: nothing new. The save is the one a click runs.
- Refreshed, reopened, duplicated or closed: the typed text is lost, as before. `onBeforeNavigate` does not fire.
- Asleep or discarded: nothing is kept outside the page, and no message is sent.
- Brought back by Back: inside the app, Back is a page change and saves. A page the browser brings back whole keeps its field as it was.
- A tab of the version before: no new message, lock or stored value.
- A save still running when the page goes, or when the row changed in another tab: the write's refusal is the message.
- After all tabs are closed: nothing new stays.
