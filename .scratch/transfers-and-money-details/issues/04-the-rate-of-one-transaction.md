# 04: The rate of one transaction

**What to build:** A line paid from a USD wallet on a day the bazaar gave 19.5 can say so: `rate:19.5` stores that **Rate** on this one transaction, in place of the one from the rate list. No other transaction and no entry of the list changes. The rate shows in "Reads as" and in the details of every transaction in another currency, and is changed and cleared in the details and in the More field.

Spec: `../spec.md` (What a row may hold; Database functions: transactions, Rate; The quick-line reader: `rate:`; "Reads as"; The grid; The details pane; Further Notes, choice 11; user stories 88 to 99).

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] `rate:19.5` on a line in a wallet of another currency stores 19.5 on that row, and every other row and the rate list are unchanged (a done-when line)
- [ ] `rate:` in a main currency wallet is refused with the reason; a rate of zero, below zero or not a number is refused; `.` and `,` both work
- [ ] A line with a typed rate saves on a day the list has no rate for
- [ ] When the date changes, a rate that differs from the list's rate for the old date is kept, and one that equals it follows the list to the new date
- [ ] A move to a wallet of another currency takes the list's rate for the new currency; a move within one currency keeps the rate
- [ ] `rate:` on a line with no `>` no longer says it comes in milestone 8
- [ ] "Reads as" has a Rate row only in a wallet of another currency, saying "from your rates" or "typed"
- [ ] The details pane has a Rate row only in a wallet of another currency; typing changes it, clearing puts back the list's rate for the row's date
- [ ] The More cell writes `rate:` only when the stored rate differs from the list's rate for the row's date; it reads `rate:`, and a missing one puts the list's rate back
- [ ] Written back as a quick line it has `rate:` only when it differs from the list's, and reads again to the same fields
- [ ] The day total in the main currency uses the row's own rate
- [ ] Stories: a details pane with a typed rate
