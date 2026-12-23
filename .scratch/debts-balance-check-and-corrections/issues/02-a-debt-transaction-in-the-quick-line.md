# 02: A debt transaction in the quick line

**What to build:** `/debt @ali -500` records 500 out of the wallet to Ali and `/debt @ali +500` records 500 in from him: one **Debt transaction**, a row in the built-in category Debt with exactly one **Person**. The line shows in "Reads as", saves on Enter, changes the wallet's balance, and appears in the day card. It is neither income nor expense.

Spec: `../spec.md` (What a row may hold: Debt transaction; Database functions: transactions; The quick-line reader; Suggestions; "Reads as"; The day cards; Settled with variant B, 10; choices 5, 7, 8 and 12; user stories 1 to 23, 29, 33 and 35 to 38).

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] The draft of a transaction gains a direction, money in or money out: required with the category `debt`, refused with any other; the amount stays unsigned in the draft and the direction gives its sign
- [ ] The database layer refuses a debt transaction without exactly one person, and with an item, product, quantity, shop, event, price before discount, period, refund mark, "to finish" mark, typed rate or receipt
- [ ] The original amount of a debt transaction carries the sign of its amount
- [ ] The reader, test-first: `/debt`, one `@` person and an amount with `+` or `-` glued in front, with optional `$` wallet, `orig:`, `date:`, `#` tags and a last `;` note, in any order
- [ ] No sign, no person and more than one person are each "cannot save" with their reason, as a missing amount is
- [ ] Bare text, a quantity, `*`, `shop:`, `^`, `was:`, a percent, `!refund`, `period:`, `rate:`, `fee:`, `?` and a sum after the sign are each unreadable on a debt line, marking their own piece with a reason
- [ ] A signed amount on a line that is no debt is unreadable, with a hint that a sign is typed only with `/debt`; `-10%` keeps its meaning
- [ ] `/debt` while a receipt is open is unreadable with the reason; adding a debt transaction to a receipt is refused by the database layer
- [ ] The category suggestions offer Debt, except while a receipt is open; a new person can be created from the line by "Create …"
- [ ] "Reads as" shows Category, Person, "Money out to Ali" or "Money in from Ali" with the amount, Wallet, Original amount, Tags, Date and Note
- [ ] Enter saves the line and clears it; a debt line among several pasted lines becomes one debt transaction
- [ ] The day card shows the row with the Debt icon, "To Ali" or "From Ali", tags, note and the signed amount with no income or expense colour
- [ ] With all wallets shown, debt transactions are left out of the day total and of inflow, outflow and net; with one wallet shown they count by their sign
- [ ] The wallet's balance changes by the signed amount; delete and undo work as for any row
- [ ] A saved debt transaction is written back as a quick line with its sign and reads again to the same fields
- [ ] Every example single line of the feature scope reads as written
- [ ] Until tickets 03 and 04, the row in the grid and the details show the debt transaction without letting a change break its rules (a refused change says why)
- [ ] Stories: the day card with a debt transaction each way; "Reads as" with a debt line and with one holding an original amount
