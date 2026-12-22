# 07: A discount on the whole receipt

**What to build:** I type `10%`, or the paid total from the paper, once in the slip's Discount field. The app spreads it over the lines by their share, so they add up exactly to the paid total, and every line keeps its price before discount. A typo is undone right after.

Spec: `../spec.md` (The discount; Database functions: Receipts, Spread a discount).

**Blocked by:** 01 (A discount on one line), 06 (The total check)

**Status:** ready-for-agent

- [ ] The Discount field takes a percent, with decimals too, or a paid total, and is empty again after the spread
- [ ] The spread works on the amounts paid now, in whole minor units: each cut is rounded down and the leftover goes on the largest line, the first of equals
- [ ] The lines add up exactly to the paid total, and no line reaches zero
- [ ] A line's price before discount becomes its old amount, unless it already has one, which stays
- [ ] Money-in lines and lines in another currency keep their amounts
- [ ] Refused with the reason, and kept in the field: no lines, 0 %, 100 % or more, a paid total of zero or not below the current sum, and a spread that would take a line to zero
- [ ] The message says what was done ("10 % off 12 lines.") and its Undo puts every line back exactly
- [ ] A line added afterwards keeps its typed amount
- [ ] All lines change in one write transaction
- [ ] Pure tests of the spread, written first, cover many made-up receipts and each refusal; tests on real SQLite cover the write and its undo
