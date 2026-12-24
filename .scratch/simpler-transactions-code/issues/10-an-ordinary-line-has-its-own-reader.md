# 10: An ordinary line has its own reader

**What to build:** the **Quick line** reads every line as before. In the code, an ordinary line is read by a function of its own, as a transfer is, and the values read are the draft.

Spec: `../spec.md` ("The quick-line reader"; user stories 28, 36 and 37).

**Blocked by:** 09 (A typed usual unit keeps the product's size)

**Pull request:** E

**Status:** resolved

- [x] The reader finds the names, then the numbers, then hands over to the reader of a transfer or to that of an ordinary line, debts included
- [x] Values and their sources are two separate objects, and no field is copied by hand from the reading to the draft
- [x] "Reads as" shows the same rows, in the same order, with the same sources
- [x] Every refusal has the same reason as before
- [x] In the tests of the quick line only the shape of the reading changes. Every line still gives the same values, sources and draft
- [x] The stories of "Reads as" are unchanged
- [x] `pnpm check` passes

## Comments

The reader of an ordinary line is `readOrdinaryLine` in `logic/read-ordinary-line.ts`, which also holds `TransactionLine`. The reading of such a line is `fields`: the wallet's `currency`, `values` (the draft, whose amount may still be missing) and `sources`. A new field of a transaction goes into `TransactionLine` and `values`. The price per unit and the percent off are sources, because they only say where the amount comes from.

A note that is not typed is now an empty text in the reading, as in the draft, so one expectation of the tests changed from none to empty.
