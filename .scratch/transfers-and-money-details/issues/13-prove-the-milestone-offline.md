# 13: Prove the milestone offline

**What to build:** The proof that milestone 8 works as one thing, offline and by keyboard alone, and the bookkeeping that releases it.

Spec: `../spec.md` (Testing Decisions, 4; Done-when lines and where they are proven; When this ships; user stories 124 to 129).

**Blocked by:** 01, 02, 03, 04, 05, 06, 07, 08, 09, 10, 11, 12

**Status:** resolved

- [x] One end-to-end test, offline and by keyboard only: enter `$usd > $cash 100 = 1950 fee:5`, see one row and the three balances on the Wallets page, take the offered rate and see it in Settings, enter a refund and see the wallet's balance rise, restart the browser, change the transfer's date in its details and see one row on the new day, delete it and undo
- [x] Every example single line of the feature scope reads as written, except `/debt`; every example receipt line reads as written
- [x] The quick line has no "comes in milestone 8" reason left, and the list of later pieces is gone
- [x] Each done-when line of the milestone is proven by a test, as the spec's Further Notes say where
- [x] The five columns (`transfer_id`, `original_amount`, `original_currency`, `period_start`, `period_end`) are added to the released list in the schema test
- [x] The boxes in the milestone file are ticked and its common list in the milestones README is checked
- [x] The feature scope says that `date:` may follow on a transfer, that a refund needs a category, and what `rate:` means on an exchange
- [x] The architecture document names the transfers module where it lists the database layer's entities
- [x] `pnpm check` passes

## Comments

All criteria are met. No bug was found in the feature, and no older end-to-end test had to change.

- The end-to-end test is `e2e/transfers-and-money-details.test.ts`. "Three balances" are read as the two wallets and the total. It first saves the rate 19.2 from 2020, because an exchange, and a move to another day, need a rate in the list for that day. The new day is yesterday, or tomorrow on the first of a month, because the list shows one month.
- Every example line of the feature scope is now read in `logic/quick-line.test.ts`, in "the example single lines of the feature scope" and "the example receipt lines of the feature scope".

Where each done-when line is proven, by the name of the tests:

1. Two halves and a fee, one row: `src/db/transfers.test.ts`, "adding an exchange" and "a fee on a transfer"; `logic/day-entries.test.ts`, "has an exchange with a fee as one entry".
2. A change of one half and a delete: `src/db/transfers.test.ts`, "changing a transfer" and "deleting a transfer".
3. Equal amounts in one currency: `src/db/transfers.test.ts`, "adding a transfer" and "changing a transfer".
4. The total of all wallets: `src/db/transfers.test.ts`, "moves each balance by the amount and leaves the total of all wallets as it was".
5. The offer: `logic/rate-offer.test.ts`, and "the offer to make a rate current" in the page test.
6. Refused in an open receipt: `logic/read-transfer.test.ts`, "cannot be saved while a receipt is open"; `src/db/receipts.test.ts`, "refuses a line in the Transfer category and stores nothing" (added here); `src/db/transfers.test.ts`, "do not put it on the open receipt".
7. A refund: `logic/quick-line.test.ts`, "reading !refund"; `src/db/transactions.test.ts`, "a refund".
8. The rate of one line: `src/db/transactions.test.ts`, "the rate of one transaction".

The documents also follow "Settled while building" now: a receipt discount and refund lines, the wallet of a row with an original amount, and the names of the built-in categories. The data model says that a half never has an original amount or a "to finish" mark, and a fee no tags or note.

The common list of the milestones README:

- Data entered in a build of `main`, with a category of the user named Commission, was opened once by hand in this build in Chrome: the rows were the same. The lasting test is in `src/db/migrations.test.ts`.
- Phone width was only emulated (375 px in Chrome, light and dark: the list, the details of an exchange, the add pane and the Categories page). Nothing scrolls the page sideways.
- The offer of a rate covers the last rows of the details on a phone until it goes away by itself.
