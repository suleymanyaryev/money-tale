# 08: A fee on a transfer

**What to build:** What the bank took for a transfer is typed with it: `fee:5`. The **Fee** is saved as a third transaction, an expense in the built-in category Commission on the from wallet, with the transfer's `transfer_id`. It shows on the transfer's row and counts as money out, like any expense.

Spec: `../spec.md` (What a row may hold: Fee; Database functions: transfers, Add; The quick-line reader: `fee:`; "Reads as"; The day cards; user stories 33 to 36, 43, 47, 49, 71).

**Blocked by:** 06

**Status:** ready-for-agent

- [ ] `$cash > $home 520 fee:5` writes the two halves and a fee row: −5 in `commission` on the from wallet, the same date and `transfer_id`, with no tags and no note of its own
- [ ] With ticket 07 done, `$usd > $cash 100 = 1950 fee:5` makes two halves and a fee, shown as one row (a done-when line)
- [ ] The fee is read in the from wallet's currency with its decimals; a zero or unreadable fee is refused; a second `fee:` is refused
- [ ] `fee:` on a line with no `>` is unreadable, with a hint to `/commission`; `fee:` no longer says it comes in milestone 8
- [ ] The three rows have rising creation times in the order out, in, fee
- [ ] "Reads as" has a Fee row
- [ ] The fee is not a row of its own in the day card: it stands on the transfer's row as `fee 5.00 TMT`
- [ ] In a list filtered to the from wallet the fee stands on the half's row; in the to wallet's list there is none
- [ ] The fee counts in outflow and in the day total, with all wallets and with the from wallet shown
- [ ] The from wallet is lower by the amount and the fee
- [ ] Story: a transfer with a fee in the day card
