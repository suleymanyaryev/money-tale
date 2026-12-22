# 01: A period on a line

**What to build:** A salary paid in December for October, or a fee paid for half a year, can say which months it is for. `period:2026-10` and `period:2026-06..2026-11` on a quick line store a **Period** on the transaction. It shows in "Reads as", on the row in the day card and in the details, and is added, changed and cleared in the More field and in the details. It changes no total.

Spec: `../spec.md` (Tables; What a row may hold; Database functions: transactions; The quick-line reader: `period:`; The grid: the More cell of an ordinary row; The day cards; The details pane; Settled with variant A, 4; user stories 116 to 123).

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] `transactions` gets `period_start` and `period_end`, optional months as `2026-10`; both filled or both empty, equal for one month
- [ ] `/salary @ykjam 9000 period:2026-11` stores one month, and `period:2026-06..2026-11` stores the first and the last
- [ ] A last month before the first, a month that does not exist, half a period and anything but months are unreadable, each with a reason and an example; the database layer refuses the same
- [ ] A period works on income and expense lines, on single lines and on receipt lines; a second `period:` on a line is refused
- [ ] `period:` no longer says it comes in milestone 8
- [ ] "Reads as" has a Period row
- [ ] The day card row and the details show the period for reading as `Oct 2026` and `Jun – Nov 2026`
- [ ] The details pane has a Period row, typed as after `period:`; clearing it removes the period; it says what is stored in words
- [ ] The More cell reads and writes `period:`; a missing `period:` clears it; the cell's "only … go in More" reason names it
- [ ] A saved transaction written back as a quick line has `period:` in the typed form, and reads again to the same fields
- [ ] Delete and undo of a transaction keep the period
- [ ] The transaction stays in the month of its date in the day cards and the month flows
- [ ] Stories: a day card row and a details pane with a period, "Reads as" with a period
