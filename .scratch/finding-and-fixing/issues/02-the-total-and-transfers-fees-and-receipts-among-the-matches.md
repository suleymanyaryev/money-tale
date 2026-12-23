# 02: The total, and transfers, fees and receipts among the matches

**What to build:** Over the matches the user sees how many there are, with money in, money out and net. Transfers, fees and receipt lines show in the search the way they show in the day cards.

Spec: `../spec.md` (The list while a search is on: transfer, fee, receipt; The total; user stories 30 to 35, 45, 47).

**Blocked by:** 01 (Find by the search line)

**Status:** ready-for-agent

- [x] The total is one pure function over all matches, also those not drawn, and changes with the filters
- [x] With no wallet or several filtered: main currency at each row's stored rate, transfer halves and debt transactions left out. With exactly one: its currency, everything by its sign. A refund lowers Out
- [x] A transfer matches when either half does and is one row; with exactly one wallet filtered it shows that wallet's half, and editing it changes both halves
- [x] A transfer and its fee count as one match when both match
- [x] A fee whose transfer does not match is a row of its own, and Enter on it opens the transfer's details
- [x] A receipt's row shows only its matching lines and starts unfolded; the day's total is of its matches
- [x] Story: the total
