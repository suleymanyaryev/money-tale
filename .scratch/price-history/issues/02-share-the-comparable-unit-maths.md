# 02: Share the comparable-unit maths

**What to build:** A move with nothing visible. The last-price hint already knows how to turn a purchase into a price per **Comparable unit**, but that maths sits inside the Transactions feature. The price history page needs the same answers, so the maths moves to the shared quantity code. The hint works like before.

Spec: `../spec.md` (Implementation Decisions, "Numbers", the points on the comparable unit and on the shared maths). Terms: **Comparable unit**, **Purchase** in `GLOSSARY.md`.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] The shared quantity code answers, as pure functions with tests of their own: what the comparable unit of a unit and size is (today `contentOf(...).of`, which stays), which unit a price is shown per (today `shownPer` in the hint's logic), and the price of a paid amount for a quantity, unit and size, per one of the unit it is shown per (today worked out inline in `lastPrice`)
- [x] The price function takes the paid amount as unsigned minor units and returns whole minor units with a half going up, as the hint does today. It also lets two prices be compared exactly, without rounding first (the page picks lowest and highest that way)
- [x] 2 packs of 40 items for 300.00 give 3.75 per item; 4 bottles of 0.5 l for 20.00 give 10.00 per l; 500 g for 3.00 gives 6.00 per kg; 2 with no unit for 6.00 give 3.00
- [x] The hint uses the shared functions and keeps no copy of the maths. Its own rules stay in its logic: same currency only, the shop of the line first, the proposal, the change in percent
- [x] The tests of the hint pass unchanged, in Bun and in Vitest. The places that show the hint (the quick line, an entered row, the details) show what they showed

## Answer

The maths of a price per **Comparable unit** is now in `src/shared/quantity/quantity.ts`, with tests beside it. The last-price hint uses it and its tests pass unchanged. Nothing changes on the screen.

- `exactPrice(paid, bought)` makes a price that is never rounded, `comparePrices(a, b)` compares two of them, and `roundedPrice(price, per?)` gives whole minor units.
- `shownPer(unit)` moved over as it was. `contentOf(...).of` stays the comparable unit.
- The hint shows a pack of 40 items per pack, while the examples here want it per item. So `roundedPrice` is per one comparable unit, and the hint gives it `shownPer(...)` as `per`.
- The hint keeps its proposal and its change in percent, worked out from the shared exact prices.
- That the hint shows what it showed was checked by the component tests of the Transactions feature, not with pictures: no component changed.
