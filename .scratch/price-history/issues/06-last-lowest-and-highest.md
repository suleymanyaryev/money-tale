# 06: Last, lowest and highest

**What to build:** Above the list the page says the last, the lowest and the highest price of the purchases listed, each with its date, shop and product, so the lowest price tells where it was. The three rows are tagged in the list.

Spec: `../spec.md` (Solution, points 5 and 6; Implementation Decisions, "Numbers", the point on rounding and ties; user stories 32 to 36). The look: branch `prototype/price-history`, layout B, the caption row under the chart and the tags on rows. The chart itself is ticket 07; until then the caption sits where the chart's card will be.

**Blocked by:** 03

**Status:** resolved

- [x] The pure function returns the last, lowest and highest price of exactly the rows it lists, so they follow whatever narrows the list (after tickets 04 and 05: the group, the product and the shop)
- [x] Last is the newest purchase: by date, then by time of entry
- [x] Lowest and highest are picked on the exact price, not the rounded one: of two purchases that both show 3.33, the truly lower one is the lowest. On a tie the newest purchase wins
- [x] The caption shows each of the three with its price and unit, its date, its shop or "No shop", and its product when it has one
- [x] The rows of the last, lowest and highest are tagged "last", "lowest", "highest". A row can carry more than one. On a phone the tags are dots with a name for assistive technology
- [x] With one purchase all three are that purchase. With none listed ("No purchases yet", "No purchases match") the caption is not rendered
- [x] A discounted purchase counts with its paid price, never the price before discount
- [x] The colours of the three tags come from the tokens and read in the light and the dark theme
- [x] Tests: the pure function (the three under a narrowed list, the tie, the two prices that round the same, one purchase, a discount)
- [x] Stories: the caption; a row with one tag and with two

## Answer

The price history page now says above the list what the last, the lowest and the highest price was, with the date, shop and product of each. Their rows are tagged in the list, and on a phone the tags are dots.

- Every criterion holds. The page was also looked at in the built app, from 320 to 1280 px.
- The caption follows the pickers of ticket 05 and stands under them. With "No purchases match" it is gone.
- A long shop or product name wraps in the caption, where the prototype cut it off: the caption is there to say where the price was.
- Dates leave out this year, as in the list.

### For agents

- `threePricesOf(rows)` in `logic/three-prices.ts` takes the listed rows, newest first, and gives `{ last, lowest, highest }`, or undefined with no rows. It is `three` of `PriceHistory`. `marksOf(id, three)` says which of them a row is.
- `PricedPurchase` got `exact`, the price that is never rounded. It holds `bigint`, so a row cannot go through `JSON.stringify`.
- For ticket 07: `components/three-prices-caption.tsx` draws its own card for now. Move `rounded-xl border border-edge bg-surface` from its `dl` to the card around the chart, and leave `border-t border-edge` on the `dl`. The colours are ink, good and danger (`components/mark-dot.tsx`).
