# 10: Fix a transfer in its details

**What to build:** Enter on a transfer's row opens its details: From, To, Amount out, Amount in, Rate, Fee, Tags, Date and Note. A change there changes every row the transfer is made of, so the halves never drift apart. The fee is added, changed and removed there too.

Spec: `../spec.md` (Database functions: transfers, Change; The details pane: a transfer; Further Notes, choice 5; user stories 37 to 40 and 53 to 62).

**Blocked by:** 07, 08

**Status:** resolved

- [x] One function changes a transfer by its `transfer_id`, in one write
- [x] A changed date changes both halves and the fee; each row takes the rate list's rate for the new date (a done-when line)
- [x] A changed note changes both halves (a done-when line); changed tags change the links of both halves, and the fee has none
- [x] A changed amount on a same-currency transfer changes both halves and keeps them equal (a done-when line)
- [x] On an exchange the amount out and the amount in change each on its own, and the shown rate follows
- [x] The from or the to wallet changes to another active wallet of the same currency; the fee follows the from wallet
- [x] A change to a wallet of another currency, to the other half's wallet or to an archived wallet is refused with the reason
- [x] A fee typed on a transfer with none adds the fee row; a changed fee changes only that row; a cleared fee deletes it and keeps the transfer
- [x] The details open from the transfer's row with all wallets shown and with either wallet's filter, and are the same
- [x] The pane's title is Transfer; Amount in shows only for an exchange; Rate is read-only and worked out from the two amounts
- [x] The "stored" column says in words which wallet lost and which gained how much
- [x] Every row is edited by keyboard as the rows of an ordinary transaction are, and a refused value stays in its row with the reason
- [x] A saved transfer is written back as a quick line (`$from > $to amount`, `= amount` for an exchange, `fee:`, tags, `date:`, the note) and reads again to the same transfer
- [x] Stories: the details pane of a same-currency transfer and of an exchange with a fee

## Comments

Choices where the spec is silent:

- Rate shows only for an exchange, as Amount in does. In one currency it would always be 1.
- In the "stored" column From says `lost 520.00 TMT` and To says `gained 520.00 TMT`. What was lost is the amount out, without the fee, which has its own row. Amount out of a transfer in one currency names both halves: `−520.00 and +520.00 TMT`.
- Only a changed date takes the rates again. A change of an amount, a note or a wallet keeps the stored rates. A fee added later takes the list's rate for the date of the transfer.
- A row that no value changes on is not written, and keeps its `updated_at`.
- A fee added later is timed after both halves, so the three rows keep their order.
- A fee of zero is refused. Only an empty field removes the fee.
- An archived wallet cannot be named in From or To: `No wallet “Old”.`, as in an ordinary transaction. The database function gives its own reason.
- A change of either amount of an exchange makes the offer of ticket 12, also when the other rows stay as they are.

For later tickets:

- `changeTransfer(transferId, changes)` in `src/db/transfers.ts` takes the names of `TransferDraft`, with `fee: null` to remove it. It returns `{ out, into, fee }` as `addTransfer` does. An unequal `amountOut` and `amountIn` in one currency are refused; one of them alone changes both halves.
- `wholeTransfersQuery(ids)` gives the rows with these ids and, for one of a transfer, all its rows, from either half. `transferOf(rows)` in `logic/transfer-details.ts` sorts the rows of one transfer into `{ out, into, fee }`.
- `transferAsQuickLine` writes a transfer back, and `transferText` gives the text of one field.
- `editTransfer` in `utils/edit-transfer.ts` keeps or refuses one field. What was refused is under the id of the out half, whichever half was chosen: `rejectionKey(out.id, field)`. It does not set `useGrid.keeping`, which `finishEdit` waits for, so the grid row needs that itself.
- The details of a transaction and of a transfer share `DetailsFrame`, `FieldRow` and `useDetailsFields`.
