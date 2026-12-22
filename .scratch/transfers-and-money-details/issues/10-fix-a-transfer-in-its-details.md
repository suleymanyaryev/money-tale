# 10: Fix a transfer in its details

**What to build:** Enter on a transfer's row opens its details: From, To, Amount out, Amount in, Rate, Fee, Tags, Date and Note. A change there changes every row the transfer is made of, so the halves never drift apart. The fee is added, changed and removed there too.

Spec: `../spec.md` (Database functions: transfers, Change; The details pane: a transfer; Further Notes, choice 5; user stories 37 to 40 and 53 to 62).

**Blocked by:** 07, 08

**Status:** ready-for-agent

- [ ] One function changes a transfer by its `transfer_id`, in one write
- [ ] A changed date changes both halves and the fee; each row takes the rate list's rate for the new date (a done-when line)
- [ ] A changed note changes both halves (a done-when line); changed tags change the links of both halves, and the fee has none
- [ ] A changed amount on a same-currency transfer changes both halves and keeps them equal (a done-when line)
- [ ] On an exchange the amount out and the amount in change each on its own, and the shown rate follows
- [ ] The from or the to wallet changes to another active wallet of the same currency; the fee follows the from wallet
- [ ] A change to a wallet of another currency, to the other half's wallet or to an archived wallet is refused with the reason
- [ ] A fee typed on a transfer with none adds the fee row; a changed fee changes only that row; a cleared fee deletes it and keeps the transfer
- [ ] The details open from the transfer's row with all wallets shown and with either wallet's filter, and are the same
- [ ] The pane's title is Transfer; Amount in shows only for an exchange; Rate is read-only and worked out from the two amounts
- [ ] The "stored" column says in words which wallet lost and which gained how much
- [ ] Every row is edited by keyboard as the rows of an ordinary transaction are, and a refused value stays in its row with the reason
- [ ] A saved transfer is written back as a quick line (`$from > $to amount`, `= amount` for an exchange, `fee:`, tags, `date:`, the note) and reads again to the same transfer
- [ ] Stories: the details pane of a same-currency transfer and of an exchange with a fee
