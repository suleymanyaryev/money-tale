# 09: Count a wallet

**What to build:** On a wallet's pane, "Count" lets the user type the money really in the wallet. The app records one **Correction** for the difference, a transaction in the built-in category Correction, so the wallet's balance then equals the counted amount. When the two agree, nothing is recorded.

Spec: `../spec.md` (What a row may hold: Correction; Database functions: wallets, "Count"; The Wallets page, "Count"; The day cards; Settled with variant B, 10; choices 6, 9 and 10; user stories 85 to 98 and 108). The look is Count of the prototype (branch `prototype/m09-debts`).

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] A count function takes a wallet, the counted amount in whole minor units and a date; in one write it reads the balance and, when they differ, inserts one correction for counted minus balance with the rate valid on the date, and returns it
- [ ] When they agree it writes nothing; a second count with the same amount after the first writes nothing
- [ ] The correction is minus when the wallet holds less than the app says and plus when it holds more; afterwards the wallet's balance equals the counted amount
- [ ] An archived wallet is refused; the ordinary add still refuses the category `correction`
- [ ] Count is an action of the chosen wallet's pane, as a button and by a key listed in the palette; an archived wallet has none
- [ ] It shows the app's balance, one field for the counted amount and the difference while typing
- [ ] The counted amount is read with the wallet's decimals; a sum works (`300+80+20`); a minus is allowed; a text that is no number stays in the field with the reason
- [ ] Enter records with today's date; Esc cancels
- [ ] The message says "Correction of −12.50 TMT recorded" with an undo that deletes it, or "Cash agrees. Nothing recorded."
- [ ] The day card shows a correction with the Correction icon, "Correction" and its signed amount
- [ ] A correction counts by its sign in the day total and in inflow, outflow and net, with all wallets and with one wallet shown
- [ ] Delete and undo work on a correction as on any row
- [ ] Until ticket 10, a change of a correction's category is refused with a reason
- [ ] Stories: the wallet pane with Count showing a difference and agreeing; the day card with a correction each way
