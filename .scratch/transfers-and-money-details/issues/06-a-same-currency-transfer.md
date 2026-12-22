# 06: A same-currency transfer from the quick line

**What to build:** Money moved between two wallets of one currency is typed once: `$cash > $home 520`. The app writes the two linked halves of the **Transfer**, one out of Cash and one into Home Balance, and shows them as one row in the day card. A transfer is never income or expense, has no item, category, person, event or shop, and cannot be typed while a receipt is open.

This ticket is the tracer for transfers: the column, the function that adds one, the reader's transfer line, "Reads as", the day card and the totals. The exchange, the fee, deleting and fixing come in the next tickets.

Spec: `../spec.md` (Tables; What a row may hold; Database functions: transfers, Add; The quick-line reader: a transfer line; "Reads as"; The day cards; Settled with variant A, 3; Further Notes, choices 1, 6 and 14; user stories 1 to 17, 42, 44 to 46, 48, 50, 67, 70 to 72).

**Blocked by:** 05

**Status:** resolved

- [x] `transactions` gets `transfer_id` with an index; it has no table behind it
- [x] Adding a transfer writes, in one write, a half with a minus amount on the from wallet and a half with the equal plus amount on the to wallet, both in the category `transfer`, with one new `transfer_id`, the same date, note and tags, and no "to finish" mark
- [x] The database layer refuses the same wallet twice, an archived wallet, a zero amount and wallets of two currencies (until ticket 07)
- [x] The total of all wallet balances is the same before and after (a done-when line); each wallet moves by the amount; both wallets' currencies are locked
- [x] `$cash > $home 520` reads as a transfer; a sum works as the amount; the amount takes the from wallet's decimals; `>` stands between spaces
- [x] `date:`, `#` tags and `; note` may follow; the date at the top is used otherwise
- [x] Unreadable, each with its reason on its own piece: the same wallet twice, a wallet missing on either side, an archived wallet, and any of an item, category, person, event, shop, quantity, discount, `!refund`, `period:`, `orig:` or `?`
- [x] With a receipt open the line cannot be saved, with the reason (a done-when line)
- [x] `>` no longer says it comes in milestone 8; wallet suggestions work after `$` on both sides
- [x] "Reads as" shows From, To, Amount, Tags, Date and Note for a transfer line
- [x] Enter saves it and clears the line; a transfer among several pasted lines becomes one transfer
- [x] In the day card the two halves are one entry, where the earlier of them is, with the Transfer icon, `From → To`, one plain amount with no sign or colour, the tags and the note; it is one stop for the keyboard
- [x] In a list filtered to one wallet the entry is that wallet's half: `To Home Balance` with the minus amount, or `From Cash` with the plus amount
- [x] With all wallets shown the halves are left out of the day total and of inflow, outflow and net; with one wallet shown its half counts
- [x] Until ticket 11 the entered transfer does not join the grid; until ticket 10 Enter on its row opens nothing
- [x] Stories: a same-currency transfer in the day card, and one wallet's half; "Reads as" for a transfer

## Comments

- The reading of a line with `>` has `transferFields` and `transferDraft` (`logic/read-transfer.ts`) in place of `fields` and `draft`. The draft names its amount `amountOut`, so tickets 07 and 08 add `amountIn` and `fee` beside it. `TransferDraft` in `src/db/transfers.ts` has the same names.
- `addTransfer` returns `{ out, into }`, the two stored rows. `into` stands for "in", which is a reserved word.
- A day entry of a transfer is `{ kind: 'transfer', half }`: the first half the list has. Its id is the id of the row, of its keyboard stop and of what `useList.chosen` holds. The month query gives each half `otherWalletId` and `otherAmount`; both are empty on every other row, the fee too.
- Halves are left out of the totals of all wallets in one place, `rowValue`, by the category `transfer`. So a fee, which is in Commission, will count with no further change there.
- The pieces of a transfer line may stand in any order around the two wallets, so `$cash 520 > $home` reads too.
- A `>` with a wallet missing on either side is itself the unreadable piece. An archived wallet reads as on any line: `No wallet “old”.`
- A word that a transfer never has is refused as such also when it cannot be read ("A transfer has no item."), and a line with `>` suggests only wallets and tags, and creates only tags. Changed after the code review of the milestone.
- Until ticket 07 a line between wallets of two currencies says "ready", and Enter then refuses it with the database's reason. `rate:` on a transfer line is unreadable, with the reason of an ordinary line in a main currency wallet.
- Choosing a transfer's row marks it and shows one sentence in place of the details ("A transfer cannot be changed here yet."), as "Settled while building", 2 says. `ChosenDetails` in the page is where ticket 10 puts the real ones.
- The ordinary delete already refuses a half, because the delete key works on a chosen row and would have left the other half alone. Ticket 09 adds the rest.
