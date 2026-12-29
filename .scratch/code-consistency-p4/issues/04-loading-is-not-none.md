# 04: Loading is not "none"

**What to build:** Choosing an entry on Lists never shows "None" under "Latest transactions" before the rows have loaded. In the code, a live read stays `undefined` until the place that draws it. See "Loading" in `../spec.md`.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Acceptance criteria

- [ ] **Lists.** With Aman chosen on People, "Latest transactions" shows its heading at once and nothing under it until the query has answered. Neither "None" nor "None, so it can be deleted" shows before that. The same holds for a built-in unit.
- [ ] **Once answered,** the rows, "None" and "None, so it can be deleted" show as today.
- [ ] **A component test** gives "Latest transactions" an answer that has not come: the heading is there and no "None". A story shows that state.
- [ ] **Every other `?? []` after a live read** is walked in the running code or a test: what does the screen draw between mounting and the answer? One that can draw the words for "none", or a wrong value, is changed to pass `undefined` on. One that only draws its rows a moment later stays, and the answer names it with that reason.
- [ ] No "Loading…" text and no skeleton is added.
- [ ] The tests pass in both `pnpm test` and `pnpm test:fast`.

## Notes

- Searched: `?? []` after a live read, outside `logic`, stands in these places.
  - **Lists:** the latest transactions of the chosen entry, twice. Changed here.
  - **Debts:** the transactions, wallets and categories of the chosen person. "Nothing owed" comes from the person's balances, not from these; the transactions give only the list of settled currencies. To walk.
  - **Transactions:** the receipts by id (its comment says "without those not read yet"); the purchases behind a price; the rows of the add pane and its last row; the seven lists handed to the readers, built before the page returns nothing while they load; the matches of a search, whose `found` stays `undefined` until answered. To walk.
  - **Command files:** three, each inside a computation of `usable`. Nothing is drawn from them, so they stay.
- Walked: on Lists, whether an entry can be deleted is known from its own row at once, so only the list under the heading waits.
- No changelog line: this is a spec's ticket.
