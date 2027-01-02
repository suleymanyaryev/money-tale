# 27: The main currency looks open before it locks

**Type:** task

**Category:** bug

**Status:** resolved

**Blocked by:** None

In Settings, the options of Main currency are enabled until the app knows whether there are rates or transactions, and only then are they dimmed with the reason. Nothing wrong can be saved: `setMainCurrency` refuses, and the message at the bottom says why.

Found while building code consistency, piece 4, by reading the code. How long the moment lasts was not measured. It was there before that piece.

## What the code does today

- `src/features/currencies/components/main-currency-settings.tsx` reads `(useLiveQuery(…)?.length ?? 0) > 0` for the rates and for the transactions, so "not read yet" counts as "none".
- The rule it breaks is in `CODING_STANDARDS.md`, "One way for each": a live read is `undefined` until it has answered.

## A way to do it

- [ ] The options are disabled, with no reason, until both reads have answered, as Delete is while the uses of a row are unread.
- [ ] A test with both reads unanswered: every option is disabled and no reason shows.

## Answer

Found already fixed on 2027-01-02, in another way than the one above. `MainCurrencySettings` returns nothing until the main currency, the rates and the transactions have all answered, so no option shows before the app knows whether it is locked. `main-currency-settings.test.tsx` covers it with "shows nothing until the … is read". The two boxes stay unticked: the options are not disabled in that moment, they are not there.
