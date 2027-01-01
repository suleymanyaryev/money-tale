# 03: A price history page for one item

**What to build:** The tracer bullet. On the Items page, with an item chosen, the user presses `prefix h` or the new "Price history" button and lands on a page of that item's purchases: date, shop, product, quantity and the price per **Comparable unit**, in the **Main currency**, newest first. When the item was bought in more than one comparable unit, only the group of the newest purchase shows for now. Up and Down walk the rows, Enter opens the transaction, and Back returns to the Items page.

Spec: `../spec.md` (Solution; Implementation Decisions, "Shape", "Numbers", "Page parts", "Keys", "Tabs and storage", "Schema"; user stories 5, 8 to 27, 30, 56, 57, 59, 60). The look: branch `prototype/price-history`, layout B, the heading and the list. Read `CODING_STANDARDS.md` and the `add-an-entity` skill first.

**Blocked by:** 02

**Status:** resolved

- [x] A new feature, prices, has one page on a new route, `/prices`, with the item's id in the address as `item`. It is not in the sections list, the sidebar or the phone navigation. It is one **Pane**
- [x] On the Items page, `prefix h` ("Price history") opens the page of the chosen item, from the list and from the item's pane, also with the cursor in a product row. Today `prefix h` has no command on that page. The command is in the command palette and the shortcuts dialog, and is not usable with no item chosen. The item's pane has a "Price history" button that does the same and shows the key while the app is armed
- [x] Opening the page pushes a history entry: Back returns to the Items page with the same item chosen
- [x] The heading is the item's name with "Price history" beside it, and a back control that does what the browser's Back does
- [x] One read in `src/db`, in a module of its own, gives the **Purchases** of a list of item ids: transactions with money out, that item and no refund mark, with what a row shows and what opening the transaction needs. A refund, an income with the item, and another item's purchase are not in it. A purchase dated after today, a "to finish" one, and one from an archived wallet or category are. It is a live query: a purchase added in another tab appears
- [x] One pure function turns the rows into the page as data. The rows are newest first: by date, then by time of entry
- [x] A row shows the date (with its year when that is not this year), the shop or "No shop", the product when there is one, the quantity as the quick line writes it (`x4 bottle (0.5 l)`), and the price with its unit (`10.00 TMT/l`, or `3.00 TMT` with no unit)
- [x] The price is the paid amount, converted to the main currency with the transaction's own **Rate** and the per-row rounding the search total uses, over the amount bought in the comparable unit. 2 packs of 40 for 300 show 3.75 per item. `ml` and `l` both show per l, `g` and `kg` per kg. With no size it is per the counted unit. A purchase in USD at 19.5 keeps its price after the rate list changes
- [x] A purchase with a price before discount shows that price, worked out the same way, struck through beside the paid one
- [x] Only the purchases in the comparable unit of the newest purchase are listed, so that two units are never on one screen. Ticket 04 adds the switch
- [x] A purchase with no quantity is not listed. Under the list one muted line says how many aren't shown ("3 purchases with no quantity aren't shown."), and is absent at zero
- [x] "No purchases yet" shows when the item has no purchase with a quantity (the count line still shows when it applies). "This item is gone", with a link to Items, shows when `item` is missing or names no item. Until the read has answered, the page shows neither rows nor an empty state; a late answer for another item is never shown under this item's name, and that is tested
- [x] When the page opens, the cursor is on the newest row. Up and Down move between rows and stop at the ends. Enter opens that transaction on the Transactions page through the public entry the Reports page uses, and Back returns to the price history
- [x] On a phone a row folds to two lines and nothing scrolls sideways at 320 px
- [x] No table and no column is added, and nothing goes to storage or a store. A refreshed or duplicated tab shows the same page from its address
- [x] Tests at the seams of the spec's Testing Decisions: the pure function, the read on real SQLite, the page rendered with the read replaced (keys, the empty states, the late answer), and the Items command
- [x] Stories: a list row plain, discounted, with no shop and no product, and at phone width
- [x] `docs/code-map.md` names the new feature and the new read

## Answer

Every item now has a price history page. Press `prefix h` on the Items page, or "Price history" in the item's pane, and you get its purchases with the price per litre, kg or whatever you count in. Enter opens the transaction, Back brings you back.

- Every criterion holds. The whole way (Items, `prefix h`, Down, Enter, Back, Back) was also walked once in the built app, in Chrome, and at 320 px.
- The button sits in the row with Merge and Delete, under the products.
- The texts use the app's curly apostrophe: "3 purchases with no quantity aren’t shown."
- A purchase that is a line of a folded receipt opens its details, with the keyboard on the first row of the list. That is how `goToTransaction` already works, so nothing changed there.

### For agents

- Two helpers moved to shared code because this page needs them too: `quantityText` to `src/shared/quantity/quantity.ts` (from the Transactions logic) and the day with its year only when that is another year, now `shortDayText` in `src/shared/date/calendar-date.ts` (from the last-price hint). Their texts did not change.
- The page is `src/features/prices`, the read `itemPurchasesQuery` in `src/db/prices.ts`.
- The page renders nothing until its reads have answered, so its pane mounts with the rows there and starts on the newest one. When the list of item ids changes while the page is open (ticket 08), it goes away for that moment and starts again on the newest row.
