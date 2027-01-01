# 05: Narrow to a product or a shop

**What to build:** Two pickers above the list. The user picks Pepsi 0.5l and sees only its purchases, picks a shop and sees what that shop charged, or both. The pickers offer only what this item was really bought as and where.

Spec: `../spec.md` (Solution, point 2; Implementation Decisions, "Shape", "Numbers" (the order of work), "Page parts" (the pickers, the states); user stories 44 to 50, 58). The look: branch `prototype/price-history`, layout B.

**Blocked by:** 03

**Status:** resolved

- [x] The page has a product picker and a shop picker, built on the shared select. Each starts with "All products" or "All shops", then the names in alphabetical order, then "No product" or "No shop" when the item has such purchases
- [x] A picker lists only products and shops that have a purchase of this item with a quantity. Its choices do not shrink when the other picker is set
- [x] A picker with nothing but its "All" entry is not rendered: no product picker for an item bought only with no product, no shop picker when no purchase has a shop
- [x] The choices are in the address as `product` and `shop`: an id, or `none`. Absent means all. The page opened with them set shows them in the pickers
- [x] Changing a picker takes the place of the history entry
- [x] The list holds only the purchases that match both pickers. The count of purchases with no quantity is counted within what the pickers leave
- [x] The comparable-unit groups come from what the pickers leave. When narrowing removes the group that was shown, the page shows the group of the newest purchase left
- [x] With a product and a shop that share no purchase, the page says "No purchases match" and keeps both pickers
- [x] A `product` or `shop` that names nothing with a purchase of this item (merged, deleted, or of another item) is ignored: the page shows as if it were not set, and the address is left alone until the user changes something
- [x] The pickers are reached with Tab and worked by keyboard. On a phone they sit side by side or stack, and nothing scrolls sideways
- [x] Tests: the pure function (the choices, "No product" and "No shop", both pickers, nothing left, the group falling back, stale values) and the rendered page (the address there and back)

## Answer

The price history page has two pickers above the list, one for the product and one for the shop. Pick either or both and the list shows only those purchases. What you picked is in the address, so a reload keeps it, and one Back still leaves the page.

- Every criterion holds. The pickers were also used by keyboard in the built app, in Chrome, and looked at on a 320 px screen.
- An item bought only with no product has no product picker, so `product=none` in its address is ignored too. Otherwise you'd be narrowed with no way to undo it. The same goes for the shop.
- An old link to a product that's gone shows the whole item. The next pick drops the old value from the address.
- A long product name is cut off in the closed picker. The list and the rows show it whole.

### For agents

- The step is `narrowed` in `src/features/prices/logic/narrowing.ts`, called first by `priceHistoryOf(purchases, search)`. The page data gained `narrowing` (the values that count) and `choices` (per picker, empty when it isn't shown).
- The view is `components/narrow-pickers.tsx`. The page writes the address with `{ ...search, ...next }`, so other fields, such as `per`, stay.
- No story: a picker is the shared select, which has its own.
- Tests: `logic/narrowing.test.ts`, and "the pickers" in `pages/prices-page.test.tsx`.
