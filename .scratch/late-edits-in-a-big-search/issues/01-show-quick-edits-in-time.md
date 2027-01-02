# 01: Quick edits in a big search show up late

Status: parked

Parked on 2027-01-02, in GitHub #131: seen only on a slowed laptop. Back when it is felt on a real one.

On a slow laptop, when you change one note after another in a search with thousands of matches, the list falls behind and shows an edit only after the next ones. No edit gets lost. Right after opening Transactions, other pages wait about 2 seconds for the same reason.

It's older than Reports: the code before it does the same.

- [ ] With 20,000 transactions on a slow laptop, a changed note shows before the next one is typed
- [ ] A page opened right after Transactions doesn't wait for its reads

## For agents

- Seen in "working in a search" of `e2e/twenty-thousand.speed.ts`, slowed with `taskpolicy -b`, at `1cda2bfd` and on `feat/m14-reports`. The list was up to 12 edits behind at `1cda2bfd`, 1 to 2 on the branch.
- Likely cause, not measured: each edit runs all live reads of the page again, and they queue up. The last-used reads of the items and products take about 2 s with this data. Measure first.
- "Clear a mark" may be the same: its median is 76 ms, but it went over 200 ms in 14 to 16 of 90 tries on both versions, at worst 527 ms.
- On mains power the test passed 6 of 6 times on both versions, so it won't show the fault there.
