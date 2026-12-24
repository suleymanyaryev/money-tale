# 14: One rate lookup, and the final check

**What to build:** every balance and total stays the same. The Transactions, Wallets and Debts pages find today's rate with one shared function. Then the whole work is checked once against the big data.

Spec: `../spec.md` ("One rate lookup"; user stories 33, 34 and 42).

**Blocked by:** 01 to 13. The code needs only 06; the final check measures the finished work

**Pull request:** H

**Status:** resolved

- [x] One pure function gives the rate valid on a date from the rate list, `1` for the main currency and nothing when the list has none
- [x] The three pages use it, and the separate query for today's rates is gone
- [x] Its tests cover the day before a rate starts, the day it starts, several rates and a rate that starts later
- [x] The totals follow the change of day at midnight, as today
- [x] The database keeps its own lookup inside a write
- [x] `pnpm check` and `pnpm build && pnpm e2e` pass
- [x] `pnpm build && pnpm speed` passes, and its numbers are written under `## Comments` beside those of milestone 10
- [x] The architecture document and the product rules match what was built

## Comments

The function is `listRate` in `shared/money/list-rate.ts`, moved there from the transactions feature. `walletsTotal` and `debtTotals` now take the rate list and the date. The database keeps `rateOn`.

### Speed with 20,000 transactions, in ms

`pnpm build && pnpm speed` on the Mac in headless Chrome, 15 repeats, at a system load of 2 to 4. Median (worst). "Milestone 10" is the "Final" column of `../../finding-and-fixing/issues/09-quick-with-20000-transactions.md`.

| Finding | Milestone 10 | Now |
|---|---|---|
| Text `car`, 1,050 matches | 79 (88) | 86 (93) |
| Text of two words `fresh ban`, 46 | 84 (98) | 85 (95) |
| Text with other letters `до`, 1,614 | 82 (102) | 89 (103) |
| One name `/Food`, 4,014 | 61 (70) | 70 (72) |
| One name `#home-ag`, 524 | 44 (50) | 46 (60) |
| Several filters `/Food #home-ag >50 fr`, 10 | 21 (30) | 27 (36) |
| Nearly everything `>0.01`, 19,535 | 139 (161) | 140 (148) |
| Half of everything `a`, 11,345 | 120 (140) | 128 (142) |

| Working in a search | Milestone 10 | Now |
|---|---|---|
| Move down in `/Food` | 32 (48) | 28 (44) |
| Hold Down for 100 rows in `/Food` | 46 (153) | 59 (157) |
| Change a note in `/Food` | 92 (116) | 92 (182) |
| Move down in `>0.01` | 32 (33) | 26 (29) |
| Hold Down for 100 rows in `>0.01` | 27 (75) | 21 (75) |
| Change a note in `>0.01` | 77 (90) | 80 (170) |
| Clear a mark in `/Food ?` | 75 (78) | 75 (81) |

| A plain month | Milestone 10, two rounds | Now |
|---|---|---|
| Go to another month | 35 (41), 42 (47) | 39 (44) |
| Move down | 32 (34), 29 (32) | 28 (31) |
| Hold an arrow for 100 rows | 19 (30), 18 (28) | 7 (34) |
| Open the app on the month | 2178 (2309), 2081 (2162) | 2131 (2232) |

No search or step took over 200 ms. Opening the app takes over 2 seconds, as it did before.

### A flaky end-to-end test, older than this work

"fits a phone with a receipt open, in light and dark" (`e2e/receipts.test.ts`) fails now and then when run many times over, almost only in WebKit: `r` right after `t` starts no receipt, or the theme does not change when checked. Of 840 runs each, 41 failed on this branch and 40 on 14fc443. The test was left as it is.
