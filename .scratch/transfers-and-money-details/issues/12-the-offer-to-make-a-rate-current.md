# 12: The offer to make a rate current

**What to build:** After I save an exchange with the **Main currency** on one side, the app offers to put the rate I really got into my rate list: `1 USD = 19.5 TMT (your rate: 19.2). Make it the current rate?` One key press takes it. Ignoring it costs nothing.

Spec: `../spec.md` (The offer to make a rate current; Settled with variant A, 5; Further Notes, choice 4; user stories 28 to 32).

**Blocked by:** 07

**Status:** ready-for-agent

- [ ] Saving an exchange from the quick line shows the offer (a done-when line)
- [ ] It shows only when one wallet holds the main currency, the rate read from the two amounts differs from the list's rate on the transfer's date (or the list has none), and the list has no rate for that currency starting after that date; when it shows and what it offers is a pure function, built test-first
- [ ] The rate offered is the main currency amount divided by the other amount; the message also says the list's rate when there is one
- [ ] Taking it saves a rate for the other currency that starts on the transfer's date, replacing one that starts that day; it then shows in Settings
- [ ] No stored transaction changes when it is taken
- [ ] The message uses the one message place the undo message uses, which gains an action with its own label; it never takes the focus and goes when the next message comes
- [ ] Once the amounts of a saved exchange can be changed (ticket 10), a change of either shows the offer by the same rule
- [ ] Story: the message with an action
