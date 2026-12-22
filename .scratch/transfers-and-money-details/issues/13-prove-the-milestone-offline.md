# 13: Prove the milestone offline

**What to build:** The proof that milestone 8 works as one thing, offline and by keyboard alone, and the bookkeeping that releases it.

Spec: `../spec.md` (Testing Decisions, 4; Done-when lines and where they are proven; When this ships; user stories 124 to 129).

**Blocked by:** 01, 02, 03, 04, 05, 06, 07, 08, 09, 10, 11, 12

**Status:** ready-for-agent

- [ ] One end-to-end test, offline and by keyboard only: enter `$usd > $cash 100 = 1950 fee:5`, see one row and the three balances on the Wallets page, take the offered rate and see it in Settings, enter a refund and see the wallet's balance rise, restart the browser, change the transfer's date in its details and see one row on the new day, delete it and undo
- [ ] Every example single line of the feature scope reads as written, except `/debt`; every example receipt line reads as written
- [ ] The quick line has no "comes in milestone 8" reason left, and the list of later pieces is gone
- [ ] Each done-when line of the milestone is proven by a test, as the spec's Further Notes say where
- [ ] The five columns (`transfer_id`, `original_amount`, `original_currency`, `period_start`, `period_end`) are added to the released list in the schema test
- [ ] The boxes in the milestone file are ticked and its common list in the milestones README is checked
- [ ] The feature scope says that `date:` may follow on a transfer, that a refund needs a category, and what `rate:` means on an exchange
- [ ] The architecture document names the transfers module where it lists the database layer's entities
- [ ] `pnpm check` passes
