# 07: The price chart

**What to build:** A line chart of the paid price over time at the top of the page, one point per purchase. Dashed lines mark the lowest and the highest price and a dot marks the last, so the three prices of the caption have a place on the chart.

Spec: `../spec.md` (Solution, point 4; Implementation Decisions, "Chart"; user stories 37 to 43). The look: branch `prototype/price-history`, layout B, the chart card with the caption as its foot. Do not copy the prototype's code: it moves the second point of a day three days to the right, which is dropped.

**Blocked by:** 01, 06

**Status:** resolved

- [x] The pure function returns the chart's points from the rows listed: one per purchase with its date, exact place in time order, price, shop and product
- [x] The chart is one line on a time axis with a point per purchase, in a card above the list with the caption of ticket 06 as its foot
- [x] Two purchases of one day are two points on that day, in the order they were entered
- [x] A dashed line with its label marks the lowest price and another the highest. The point of the last purchase is marked and labelled. The marks agree with the caption
- [x] A tip on a point shows its date, shop or "No shop", product when there is one, and the price with its unit. It uses the shared tip of ticket 01, loosened there if it does not fit
- [x] With one purchase the chart is a single dot. With none listed the chart is not rendered
- [x] The chart uses the shared look of ticket 01 and colours from the tokens, and reads in the light and the dark theme. At 320 px the labels do not overlap the line's ends or leave the card
- [x] The chart's code loads when the page is first opened, the way the Reports month bars load theirs, and is in the files cached for offline use
- [x] The chart has a name for assistive technology, takes focus with Tab, and the left and right arrows step through its points and say the date and the price
- [x] The price before discount is not plotted
- [x] Tests: the pure function (points, same-day order). No test of what the chart draws
- [x] Stories: many points, one point, two points of one day. Their pictures are read in light and dark, at desktop and phone width

## Answer

The price history page now has a line chart above the list: one point per purchase, dashed lines at the lowest and the highest price, and a dot with its price on the last. The caption is the foot of its card.

- Every criterion holds. The page was also looked at in the built app, light and dark, at 1280 and 320 px, and its chart used by keyboard.
- With one purchase there are no dashed lines, only the dot. The caption still names all three prices.
- When the highest price is 10,000.00 or more, the marks say only "Last", "Lowest" and "Highest". With the amounts they'd run into each other on a phone. The caption has the amounts.
- The side of the chart doesn't start at zero, so small moves show. It does when every price is the same.
- Less than a week of purchases is drawn as a week. Otherwise two of one day would stand at both ends of the chart.
- On a phone the tip can cover the point it is about, when that is near the right edge and its shop has a long name.
- On a parent's page the caption and the tip name the item before the shop. The main session decided this while the ticket was built.

### For agents

- `src/features/prices/logic/price-points.ts`: `pricePointsOf(rows)` is `points` of `PriceHistory`, the oldest first. `time` is the start of the day in UTC, and purchases of one day share out that day in the order of entry, so no two points have one place and none leaves its day. `timeAxisOf` gives the span and the ticks: the months, or the first and the last day when fewer than two months start in it.
- `components/price-chart-card.tsx` is the card, as tall before the chart is loaded. `components/price-chart.tsx` is the only file here that imports Recharts. Its chunk is in the list of `dist/sw.js`.
- `useLoaded` moved to `src/shared/charts/use-loaded.ts`. `ChartTip` got an optional `note` line and a `unit` per amount, and the Reports charts don't use them.
- `itemBoughtText` in `logic/purchase-texts.ts` is `boughtText` with the item before it.
- The chart is a Tab stop between the pickers and the list, so three Tab tests of `pages/prices-page.test.tsx` got one more Tab. That file replaces the chart with a list of its prices.
