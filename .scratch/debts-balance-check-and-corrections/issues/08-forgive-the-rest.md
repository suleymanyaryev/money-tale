# 08: Forgive the rest

**What to build:** Beside each balance of the chosen person on the Debts page, "Forgive the rest" closes a **Debt** nobody will pay. It writes two transactions in one wallet: a **Debt transaction** that brings the balance to zero and an expense of the same amount with that person (an income when the user is the one forgiven). The wallet's balance does not change.

Spec: `../spec.md` (Database functions: debts, "Forgive"; The People list and the person's page, "Forgive the rest"; Settled with variant B, 4; choice 4; user stories 75 to 84). The look is the Forgive form of variant B of the prototype (branch `prototype/m09-debts`).

**Blocked by:** 06

**Status:** ready-for-agent

- [ ] A forgive function in the debts module takes the person, the currency, a wallet, a category, a date and a note, and in one write reads the debt and writes both rows in that wallet, both with that date and note
- [ ] When the person owes: money in from them that closes the balance, and an expense of the same amount with that person. When the user owes: money out, and an income
- [ ] After it the balance is zero and the wallet's balance is unchanged
- [ ] Refused with a reason: a debt at zero, a wallet of another currency, an archived wallet, a category whose kind does not fit the direction, a built-in category other than Commission
- [ ] Its restore removes both rows
- [ ] Each balance that is not zero has "Forgive the rest", as a button and by a key listed in the palette (the key acts on the first balance when there are several)
- [ ] The form: Category (only expense categories when the person owes, only income categories when the user owes), Wallet (active wallets of the debt's currency, the first prefilled) and Note (prefilled "Forgiven"); Enter saves with today's date, Esc cancels
- [ ] The message says what was recorded and has one undo that removes both rows
- [ ] With no active wallet of the debt's currency the form does not open, and the action says why
- [ ] Story: the Forgive form, each direction
