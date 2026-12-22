# 01: A period on a line

**What to build:** A salary paid in December for October, or a fee paid for half a year, can say which months it is for. `period:2026-10` and `period:2026-06..2026-11` on a quick line store a **Period** on the transaction. It shows in "Reads as", on the row in the day card and in the details, and is added, changed and cleared in the More field and in the details. It changes no total.

Spec: `../spec.md` (Tables; What a row may hold; Database functions: transactions; The quick-line reader: `period:`; The grid: the More cell of an ordinary row; The day cards; The details pane; Settled with variant A, 4; user stories 116 to 123).

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] `transactions` gets `period_start` and `period_end`, optional months as `2026-10`; both filled or both empty, equal for one month
- [x] `/salary @ykjam 9000 period:2026-11` stores one month, and `period:2026-06..2026-11` stores the first and the last
- [x] A last month before the first, a month that does not exist, half a period and anything but months are unreadable, each with a reason and an example; the database layer refuses the same
- [x] A period works on income and expense lines, on single lines and on receipt lines; a second `period:` on a line is refused
- [x] `period:` no longer says it comes in milestone 8
- [x] "Reads as" has a Period row
- [x] The day card row and the details show the period for reading as `Oct 2026` and `Jun – Nov 2026`
- [x] The details pane has a Period row, typed as after `period:`; clearing it removes the period; it says what is stored in words
- [x] The More cell reads and writes `period:`; a missing `period:` clears it; the cell's "only … go in More" reason names it
- [x] A saved transaction written back as a quick line has `period:` in the typed form, and reads again to the same fields
- [x] Delete and undo of a transaction keep the period
- [x] The transaction stays in the month of its date in the day cards and the month flows
- [x] Stories: a day card row and a details pane with a period, "Reads as" with a period

## Comments

All criteria are met. Choices where the spec is silent:

- "Reads as" has the Period row only when a period is typed, as the Was row does, so the box does not grow for every line. It shows the period for reading (`Jun – Nov 2026`).
- A period over a year end is written for reading with both years: `Nov 2026 – Feb 2027`.
- "Stored as" in the details says `one month, 2026-10` or `from 2026-06 to 2026-11`.
- In the day card's small details the period stands after the event and before the note.
- "Repeat the last row" does not copy the period, as it does not copy the price before discount.
- The rule of what a period is stands once, in `src/shared/date/period.ts`. The database layer and the reader both use it, so they refuse with the same words.
