# 17: The details have no "Stored as" column

**Type:** task

**Category:** enhancement

**Status:** resolved

**Blocked by:** None

Split from 05 during triage.

**The note (2026-12-25):** In the transaction details there is a "Stored as" column. Why is it needed? Remove it.

## Agent Brief

**Category:** enhancement
**Summary:** The details of a transaction, a transfer and a debt show two columns, Field and Value. What mattered in "Stored as" moves into Value and the rest is dropped.

**Current behavior:**
The details table has a third column, "Stored as", hidden on phones. Its texts come from `storedAs` for a transaction and `transferStoredAs` for a transfer, for example "expense category", "-100.00 TMT, money out", "1210 thousandths", "worked out, not kept", "1 USD = 19.5 TMT", the currency of the wallet and the dates of the event.

**Desired behavior:**
- The table has the columns Field and Value at every width. It stays at most as wide as today, and Value takes the freed room.
- The Value of an amount shows the sign of money in or out.
- The Value of a rate reads as `1 USD = 19.5 TMT`.
- "Price per unit" and "Implied rate", which are worked out and cannot be edited, show their value in muted text and do not open for editing. No words say "worked out".
- Every other "Stored as" text is dropped, and the code that made it goes with it.
- Transfers and debts follow the same rules.

**Key interfaces:**
- `storedAs` and `transferStoredAs`: removed, with whatever of them the Value still needs moved to where the Value is made.
- The row components of the details lose the third cell.

**Acceptance criteria:**
- [x] No "Stored as" heading or cell in the details of a transaction, a transfer or a debt
- [x] An expense of 100 TMT shows a negative amount in Value, and an income a positive one
- [x] A transaction with a rate shows it as `1 USD = 19.5 TMT` in Value
- [x] "Price per unit" and "Implied rate" are muted and pressing Enter on them opens no editor
- [x] Keyboard movement and editing of the other rows work as before
- [x] knip reports no export left over from the removed column
- [x] The details stories pass in both themes

**Out of scope:**
- Which fields the details list
- The "As a quick line" box under the table
- The grid of the add pane (ticket 16)

## Answer

Built in `72d9fa0` and `28e6c1e`. Every amount in Value shows its sign and its currency, and editors open with the plain number as before. A transfer within one currency shows only its Amount out. The Rate of a transfer is worked out as well, so it is muted like "Implied rate".
