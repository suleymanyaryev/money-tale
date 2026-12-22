# 06: The total check

**What to build:** I type the total printed on the paper, and the slip tells me at once whether I missed a line: "25.00 missing", "5.00 too much" or "matches". It changes as I type and fix lines. I can close the receipt while the sums differ. The slip also has a note for the whole receipt.

Spec: `../spec.md` (The add pane: The total check).

**Blocked by:** 03 (Start, type and close a receipt)

**Status:** ready-for-agent

- [ ] The slip has Note and Printed total; both are optional, can be changed after lines are typed, are stored on the receipt only and survive a restart
- [ ] The slip shows the number of lines and the paid sum in the header wallet's currency; a money-in line counts with its sign
- [ ] One large box says "matches", the difference with its direction, or "no printed total"
- [ ] Lines in another currency are left out of the sum and named ("1 in USD, not counted")
- [ ] The check changes when a line is added, changed or deleted
- [ ] A receipt can be closed while the sums differ
- [ ] Pure tests cover the check, including a money-in line and another currency; a page test covers it while lines change; the slip's stories show no printed total, matching, missing, too much and another currency, in both themes
