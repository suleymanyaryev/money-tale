# 07: Settle

**What to build:** Beside each balance of the chosen person on the Debts page, "Settle" opens a small form with a repayment of exactly what is left. Enter records one **Debt transaction** that lowers the debt, and the page stays on the person.

Spec: `../spec.md` (Settled with variant B, 3; user stories 67, 69 and 71; stories 68, 70 and 72 to 74 are replaced by the form). The look is the Settle form of variant B of the prototype (branch `prototype/m09-debts`).

**Blocked by:** 06

**Status:** resolved

- [x] Each balance that is not zero has Settle, as a button and by a key listed in the palette (the key acts on the first balance when there are several)
- [x] The form opens under the balance it settles, with the focus in it: wallet (the active wallets of the debt's currency, the first in the wallets' order prefilled), Amount (prefilled with exactly what is left), Date (today) and Note
- [x] The wallet's label says "Into wallet" when the person owes and "From wallet" when the user owes
- [x] Enter saves one debt transaction through the ordinary add, with the direction that lowers the debt; Esc cancels and returns the focus
- [x] A changed amount gives a partial repayment; an amount of zero or one that cannot be read stays in the field with the reason
- [x] After saving, the page stays on the person, the history has the new line, and the currency shows "Nothing owed" once it is at zero
- [x] The message says what was recorded and has an undo that removes it
- [x] With no active wallet of the debt's currency the form does not open, and the action says to type the repayment in the quick line with `orig:`
- [x] The done-when line "Settle proposes a repayment of exactly what is left" is proven in the Debts page test
- [x] Story: the Settle form, each direction
