# 12: Prove the milestone offline

**What to build:** One end-to-end test proves milestone 6 in a real browser with no connection and no mouse: start a receipt, type lines with one on another wallet and one with `#-home-ag`, type the printed total, restart the browser and find the receipt still open, change the header's wallet, spread a discount, close, and see the right wallet balances. Then the milestone is ticked and the documents say what is now true.

Spec: `../spec.md` (Testing Decisions, 4; Further Notes, When this ships). Milestone: `docs/milestones/06-receipts.md`.

**Blocked by:** 01 to 11 (every other ticket)

**Status:** ready-for-agent

- [ ] The end-to-end test runs the flow above offline and by keyboard only, beside the earlier milestones' flows
- [ ] A receipt of twenty lines is entered and closed without the mouse (in this test or a page test)
- [ ] Data from milestone 5 opens unchanged after the update
- [ ] The Transactions page is readable at phone width with a receipt open, in light and dark; the report says that only an emulated phone was used
- [ ] Every "Done when" box in `docs/milestones/06-receipts.md` is covered by a test and ticked, and the common list in `docs/milestones/README.md` holds
- [ ] The feature scope's "The entering place" describes the slip, the grid showing one receipt at a time, the markers in the slip's fields, and receipts as folding rows in the day cards; the architecture document's line about the transactions feature names receipts
- [ ] `pnpm check` and `pnpm build && pnpm e2e` pass
