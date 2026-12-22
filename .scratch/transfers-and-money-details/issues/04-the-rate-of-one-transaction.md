# 04: The rate of one transaction

**What to build:** A line paid from a USD wallet on a day the bazaar gave 19.5 can say so: `rate:19.5` stores that **Rate** on this one transaction, in place of the one from the rate list. No other transaction and no entry of the list changes. The rate shows in "Reads as" and in the details of every transaction in another currency, and is changed and cleared in the details and in the More field.

Spec: `../spec.md` (What a row may hold; Database functions: transactions, Rate; The quick-line reader: `rate:`; "Reads as"; The grid; The details pane; Further Notes, choice 11; user stories 88 to 99).

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] `rate:19.5` on a line in a wallet of another currency stores 19.5 on that row, and every other row and the rate list are unchanged (a done-when line)
- [x] `rate:` in a main currency wallet is refused with the reason; a rate of zero, below zero or not a number is refused; `.` and `,` both work
- [x] A line with a typed rate saves on a day the list has no rate for
- [x] When the date changes, a rate that differs from the list's rate for the old date is kept, and one that equals it follows the list to the new date
- [x] A move to a wallet of another currency takes the list's rate for the new currency; a move within one currency keeps the rate
- [x] `rate:` on a line with no `>` no longer says it comes in milestone 8
- [x] "Reads as" has a Rate row only in a wallet of another currency, saying "from your rates" or "typed"
- [x] The details pane has a Rate row only in a wallet of another currency; typing changes it, clearing puts back the list's rate for the row's date
- [x] The More cell writes `rate:` only when the stored rate differs from the list's rate for the row's date; it reads `rate:`, and a missing one puts the list's rate back
- [x] Written back as a quick line it has `rate:` only when it differs from the list's, and reads again to the same fields
- [x] The day total in the main currency uses the row's own rate
- [x] Stories: a details pane with a typed rate

## Comments

Choices where the spec is silent:

- The refusal in a main currency wallet reads "TMT is the main currency, so its rate is always 1.", in the quick line, in More and from the database.
- The Rate row of "Reads as" says "none for this day" when the list has no rate for the day and none is typed, as Enter will be refused.
- "Stored as" in the details writes `1 USD = 19.5 TMT`. The Wallet row there now says only the currency.
- A rate typed in the More cell of a row that is not saved yet keeps that row on its wallet, so a later change of the wallet at the top does not put the rate on another currency. If the wallet of the row itself is changed before it is saved, the typed rate stays and has to be cleared in More.
- "Repeat the last row" does not copy a rate.
- When a rate of the list is changed later, older rows keep their rate, as before. They then differ from the list, so More and the quick line show `rate:` for them, and a date change keeps it (Further Notes, choice 11).
- The day total already used each row's own rate; a test in `day-cards.test.ts` proves it.
