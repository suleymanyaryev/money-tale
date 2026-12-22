# 08: A fee on a transfer

**What to build:** What the bank took for a transfer is typed with it: `fee:5`. The **Fee** is saved as a third transaction, an expense in the built-in category Commission on the from wallet, with the transfer's `transfer_id`. It shows on the transfer's row and counts as money out, like any expense.

Spec: `../spec.md` (What a row may hold: Fee; Database functions: transfers, Add; The quick-line reader: `fee:`; "Reads as"; The day cards; user stories 33 to 36, 43, 47, 49, 71).

**Blocked by:** 06

**Status:** resolved

- [x] `$cash > $home 520 fee:5` writes the two halves and a fee row: −5 in `commission` on the from wallet, the same date and `transfer_id`, with no tags and no note of its own
- [ ] With ticket 07 done, `$usd > $cash 100 = 1950 fee:5` makes two halves and a fee, shown as one row (a done-when line)
- [x] The fee is read in the from wallet's currency with its decimals; a zero or unreadable fee is refused; a second `fee:` is refused
- [x] `fee:` on a line with no `>` is unreadable, with a hint to `/commission`; `fee:` no longer says it comes in milestone 8
- [x] The three rows have rising creation times in the order out, in, fee
- [x] "Reads as" has a Fee row
- [x] The fee is not a row of its own in the day card: it stands on the transfer's row as `fee 5.00 TMT`
- [x] In a list filtered to the from wallet the fee stands on the half's row; in the to wallet's list there is none
- [x] The fee counts in outflow and in the day total, with all wallets and with the from wallet shown
- [x] The from wallet is lower by the amount and the fee
- [x] Story: a transfer with a fee in the day card

## Comments

- Not met: the line `$usd > $cash 100 = 1950 fee:5`. Ticket 07 was not in the integration branch when this one was finished, so the line cannot be typed yet. Once both are merged, prove it in `src/db/transfers.test.ts` and `logic/read-transfer.test.ts`.
- The draft has an optional `fee`, unsigned, in `TransferDraft`, `TransferLine` and `TransferFields`. `addTransfer` returns `{ out, into, fee }`, with no `fee` when none was given. The database refuses one that is not above zero.
- The day entry of a transfer is `{ kind: 'transfer', half, fee }`, where `fee` is the stored row and is missing when there is none or the list is the to wallet's. The fee never gives the entry its id, so it is no stop for the keyboard and is never the chosen row.
- `fee:` takes a sum, such as `fee:2+3`, as the amount does. A minus, a word or nothing after it is refused with "Type what the bank took after fee:, such as fee:5."
- "Reads as" always has the Fee row on a transfer line, with a dash when no fee is typed, as Tags and Note have.
- In the day card the fee is the first of the row's small details, before the tags and the note.
- `fee:` was the last word that came in a later milestone, so the list of such words is gone from the reader.
