# 01: The exchange offer keeps the typed rate

**What to build:** after an exchange typed with `rate:19.5`, the offer to make it the current rate shows 19.5, and "Make current" saves 19.5. Today the rate is worked out again from the two rounded amounts, so 3.33 USD at 19.5 offers 19.5015.

Spec: `../spec.md` (The four bugs, "Exchange offer"; user stories 1 to 4).

**Blocked by:** None (can start immediately)

**Pull request:** A

**Status:** resolved

- [x] With 19.4 in the list, `$usd > $cash 3.33 rate:19.5` offers 19.5 and saves 19.5. The test fails before the fix
- [x] The other way, 1,000 TMT to USD with `rate:19.5` offers and saves 19.5, not 19.5008
- [x] An exchange typed with both amounts offers the rate worked out from them, as today
- [x] There is still no offer at the list's own rate, when a later rate is in the list, or when neither wallet holds the **Main currency**
- [x] The transfer stores the same two amounts and rates as before, and no rate of the exchange
- [x] The comment on the worked-out rate that says it is for showing only is true again, or is corrected
- [x] `pnpm check` passes
