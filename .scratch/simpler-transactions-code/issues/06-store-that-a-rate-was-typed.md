# 06: Store that a rate was typed

**What to build:** the app knows which **Rates** I typed. When I change the date of a transaction, a typed rate stays and a rate from my list follows the new date, also after I corrected the list. Today the app guesses by comparing the rate with the list.

Spec: `../spec.md` ("The typed-rate mark"; user stories 11 to 20).

**Blocked by:** 05 (One way to write a transaction row)

**Pull request:** B

**Status:** resolved

- [x] `transactions` has one new whole-number column, `rate_typed`. No migration is written, and an empty value counts as not typed
- [x] A typed rate sets the mark, also when it equals the list's. Clearing the rate takes the list's for the date and clears the mark
- [x] A new date looks the rate up again only without the mark. A wallet of another currency always does, and clears the mark
- [x] A row saved at the list's rate still follows a new date after that day's list rate was changed. The test fails before the change
- [x] The same rules hold for one transaction, for a **Selection**, for the lines of a receipt whose date changes and for adding to a receipt
- [x] The grid and the details show `rate:` only for a marked row, and comparing with the list is gone from the database and the screens
- [x] The rows of a transfer, a **Correction** and a forgiven debt are made without the mark
- [x] Undo of a change, a delete, a change of many and an add to a receipt brings back the rate and the mark
- [x] A **Backup** holds the mark, and a backup without it restores
- [x] The column is in the list of released columns and in the data model document, and the product rules say that a typed rate stays when the date changes
- [x] `pnpm check` passes

## Comments

- "Never marked" is how the app makes the rows of a transfer, a correction and a forgiven debt. A rate typed later, in the details of a correction or of the expense row of a forgiven debt, is marked like any other.
- The More cell of a saved row whose rate is from the list now sends no `rate`, so that editing another word never looks the rate up again. Three page tests of More no longer expect `rate: null`, besides the tests that told a typed rate by comparing.
- In the details, Enter on an unchanged Rate field writes nothing, as for every field, so it does not mark a rate from the list as typed.
