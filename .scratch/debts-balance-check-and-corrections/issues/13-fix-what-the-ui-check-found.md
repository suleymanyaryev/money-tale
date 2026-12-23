# 13: Fix what the UI check found

**What to build:** The display and wording problems found by using the finished milestone by hand on 2026-12-23. The user agreed to this list.

Spec: `../spec.md` (user stories 9, 60, 96, 100 and 116; "Settled with variant B", 2 and 3).

**Blocked by:** 12

**Status:** ready-for-agent

- [ ] On a phone, the debt history shows every fact of a row (date, what, amount, note, balance after) without scrolling sideways, by stacking them; a long note wraps over the full width. From the width where the table fits, it stays a table
- [ ] In a wide window "Balance after" does not wrap its currency onto a line of its own while there is free space
- [ ] A refused value in the details shows its whole reason, at every width, for every kind of transaction
- [ ] The page does not scroll sideways at a width of 320, with all seven sections and Commands in the phone navigation
- [ ] The minus sign the app shows (−, U+2212) is read as a minus wherever an amount may have one: a debt line, the amount cell and details of a debt, a count, an opening balance. On an ordinary line it is refused with the same reason as `-`
- [ ] The message after Settle says what the history says, also when the repayment crosses zero ("Got back 60.00 TMT, borrowed 40.00 TMT")
- [ ] A line with a zero amount is "not saved" with the reason, for debts and for ordinary lines, instead of "ready, Enter saves"
- [ ] Each point has a test or a story where one can hold it
