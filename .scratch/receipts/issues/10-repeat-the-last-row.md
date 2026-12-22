# 10: Repeat the last row

**What to build:** Five kinds of juice take five amounts. `Alt+A` adds a row copied from the last one, with the cursor in the amount. In an open receipt it is a line of that receipt.

Spec: `../spec.md` (Repeating the last row).

**Blocked by:** 04 (Tags, people and event on the slip)

**Status:** ready-for-agent

- [ ] `Alt+A` works on the Transactions page, also while typing, and is in the command palette only when there is a row to repeat
- [ ] With a receipt open it repeats that receipt's last line; otherwise the last single row of the batch
- [ ] Copied: item, category, wallet, people, tags, event and "to finish", and for a single row its date and shop; not copied: amount, note and price before discount
- [ ] The new row is "not saved" until it has an amount, and the cursor is in the amount, being edited
- [ ] Once saved, the row stays selected, and `Alt+A` works again from there
- [ ] Pure tests cover the copied row; page tests cover a single row and a receipt line
