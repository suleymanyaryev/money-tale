# 12: The offer to make a rate current

**What to build:** After I save an exchange with the **Main currency** on one side, the app offers to put the rate I really got into my rate list: `1 USD = 19.5 TMT (your rate: 19.2). Make it the current rate?` One key press takes it. Ignoring it costs nothing.

Spec: `../spec.md` (The offer to make a rate current; Settled with variant A, 5; Further Notes, choice 4; user stories 28 to 32).

**Blocked by:** 07

**Status:** resolved

- [x] Saving an exchange from the quick line shows the offer (a done-when line)
- [x] It shows only when one wallet holds the main currency, the rate read from the two amounts differs from the list's rate on the transfer's date (or the list has none), and the list has no rate for that currency starting after that date; when it shows and what it offers is a pure function, built test-first
- [x] The rate offered is the main currency amount divided by the other amount; the message also says the list's rate when there is one
- [x] Taking it saves a rate for the other currency that starts on the transfer's date, replacing one that starts that day; it then shows in Settings
- [x] No stored transaction changes when it is taken
- [x] The message uses the one message place the undo message uses, which gains an action with its own label; it never takes the focus and goes when the next message comes
- [ ] Once the amounts of a saved exchange can be changed (ticket 10), a change of either shows the offer by the same rule
- [x] Story: the message with an action

## Comments

Not met: the offer after a change of a saved exchange. Ticket 10 was not in the integration branch yet when this was finished. It needs one call, `offerRate` (below), after a change of either amount.

Choices where the spec is silent:

- An exchange at the list's rate makes no offer even when rounding to whole minor units makes its two amounts divide to a slightly different rate: `$cash > $usd 1000 rate:19.4` stores 51.55 USD, which reads as 19.3986. The rates count as the same when the list's rate gives either amount from the other.
- The rate offered and saved is the one shown, rounded to six digits as everywhere else.
- The button says "Make current" and shows the key, prefix then `u`. The command palette has the same name while the offer is on screen. The Undo button looks as before.
- The offer goes away by itself after a few seconds, as every message does, and stays while its button has the keyboard.
- Of several lines entered at once, the last exchange that qualifies makes the offer.
- Taking it shows no further message. A refusal by the database is shown in the same place.
- The offer with no rate in the list on the date cannot come from the quick line today, as an exchange on such a day is refused (ticket 07). The pure function covers it.

For later tickets:

- `offerRate({ date, out, into }, rates, said?)` in `utils/offer-rate.ts` shows the offer or does nothing. `out` and `into` are `{ currency, amount }` with unsigned minor units. `said` is the text of a message about the same change, which the offer then keeps in front.
- `showMessage(text, undo, label)`: a `label` names a button that does something else than undo.
