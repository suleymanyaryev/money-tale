# 13. Price history

**Goal:** see how the price of a thing changed, and where it is cheapest.

## Stories

- I can open a page for an item and see every purchase with its date, shop, product, quantity and price per comparable unit.
- I see the last, lowest and highest price.
- I can narrow the page to one product or one shop.
- I see a line chart of the price over time.

## Rules

[Price history](../planning/feature-scope.md#price-history).

## Not included

- Comparing two items on one page
- Barcode and shop article number (later versions)

## Done when

- [x] 2 packs of 40 for 300 show as 3.75 per piece
- [x] Purchases per kilogram and per pack of one item are in separate groups and never compared
- [x] A parent item shows the purchases of its child items
- [x] A refund is left out
- [x] A discounted purchase shows the paid price, with the price before discount beside it
- [x] A purchase in another currency is shown in the main currency with its own stored rate
- [x] The page opens from an item in a row and from the items page, by keyboard

## Tables released

None. Everything on the page is worked out from `transactions`.
