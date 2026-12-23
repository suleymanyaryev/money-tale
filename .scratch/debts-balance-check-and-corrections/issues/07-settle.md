# 07: Settle

**What to build:** Beside each balance of the chosen person on the Debts page, "Settle" opens a small form with a repayment of exactly what is left. Enter records one **Debt transaction** that lowers the debt, and the page stays on the person.

Spec: `../spec.md` (Settled with variant B, 3; user stories 67, 69 and 71; stories 68, 70 and 72 to 74 are replaced by the form). The look is the Settle form of variant B of the prototype (branch `prototype/m09-debts`).

**Blocked by:** 06

**Status:** ready-for-agent

- [ ] Each balance that is not zero has Settle, as a button and by a key listed in the palette (the key acts on the first balance when there are several)
- [ ] The form opens under the balance it settles, with the focus in it: wallet (the active wallets of the debt's currency, the first in the wallets' order prefilled), Amount (prefilled with exactly what is left), Date (today) and Note
- [ ] The wallet's label says "Into wallet" when the person owes and "From wallet" when the user owes
- [ ] Enter saves one debt transaction through the ordinary add, with the direction that lowers the debt; Esc cancels and returns the focus
- [ ] A changed amount gives a partial repayment; an amount of zero or one that cannot be read stays in the field with the reason
- [ ] After saving, the page stays on the person, the history has the new line, and the currency shows "Nothing owed" once it is at zero
- [ ] The message says what was recorded and has an undo that removes it
- [ ] With no active wallet of the debt's currency the form does not open, and the action says to type the repayment in the quick line with `orig:`
- [ ] The done-when line "Settle proposes a repayment of exactly what is left" is proven in the Debts page test
- [ ] Story: the Settle form, each direction
