# 08: The debts forms asked for by a counter

**What to build:** The store of the Settle and Forgive forms takes the shape every request has: which form is open, and a counter raised on each ask that takes the focus. Nothing changes on screen. See "Requests" in `../spec.md`.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Acceptance criteria

- [ ] The store holds which form is open (the form, the person and the currency) and a counter. Asking for Settle or Forgive sets the form and raises the counter. The focus is taken when the counter rises, not when a new object is set.
- [ ] **As today, opening:** Settle and "Forgive the rest" open from their buttons and from their keys, under the balance. The focus is on Amount for Settle and on Category for Forgive, with the text selected.
- [ ] **As today, asked again:** the same form asked again takes the focus on its first field with the text selected, and keeps what was typed. The other form, or the form of another balance, takes its place, and only one is open.
- [ ] **As today, closing:** Cancel and Escape close the form and put the focus on the button it came from. A save closes it and puts the focus on the person's name. Another person, the phone Back button and leaving the page close it.
- [ ] **As today, before the wallets load:** a form asked for by key before the wallets have loaded opens once they have.
- [ ] **As today, no wallet:** with no active wallet in the currency, no form opens and the message at the bottom says so.
- [ ] The present tests of the debts page and commands pass without a change to what they expect. A test that sets the store directly asks through the functions that open the forms, or sets the counter too.
- [ ] The tests pass in both `pnpm test` and `pnpm test:fast`.

## Notes

- Searched: the store is read in the shared shell of the two forms and in the balance line; it is set by the two functions that open the forms, by Cancel in the balance line, after a save in the person's debts, and when the chosen person is left. Three tests of the debts page set it directly.
- The store keeps which form is open, unlike Count, because only one form may be open among several balances and the ask must be kept until the wallets have loaded.
- No changelog line: nothing here can be noticed.
