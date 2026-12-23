# 09: Quick with 20,000 transactions

**What to build:** The search stays quick with years of history.

Spec: `../spec.md` (Testing Decisions: Speed; Database functions: Find; user story 39).

**Blocked by:** 02 (The total, and transfers, fees and receipts among the matches), 03 (Filter by dates, amount and period), 04 (Work through the "to finish" list)

**Status:** resolved

- [x] A repeatable run fills the built app with 20,000 transactions that have names, notes, tags, people, receipts and transfers; it is not part of `pnpm check`, and no test-only code ships in the app
- [x] In Chrome, list and total show within 200 ms of the last key for: text, one name, several filters together, and a search that matches nearly everything
- [x] Moving through the list, and an edit while a search is on, stay quick in the same database
- [x] The numbers, before and after any fix, are written in this ticket under Comments
- [x] A plain month opens no slower than before the milestone

## Comments

Run with `pnpm build && pnpm speed` (`e2e/twenty-thousand.speed.ts`, data in `e2e/speed-data.ts`): 20,000 rows over five years, of them 12,893 lines of receipts and 824 rows of transfers, with 5,618 links to tags and 2,771 to people. Measured on 2026-12-23 on the Mac in headless Chrome, from the last key to the frame with the last change of the page. 15 repeats each, at a system load of 2 to 7. Not measured on a phone. The numbers of matches agree with a separate count in SQLite.

### Finding, in ms

"Before" is commit cc5c1f4, with tickets 01 to 04. No search took over 200 ms, so nothing was changed for these.

| Search | Before: median | worst | Final: median | worst |
|---|---|---|---|---|
| Text `car`, 1,050 matches | 79 | 85 | 79 | 88 |
| Text of two words `fresh ban`, 46 | 82 | 91 | 84 | 98 |
| Text with other letters `до`, 1,614 | 89 | 103 | 82 | 102 |
| One name `/Food`, 4,014 | 51 | 63 | 61 | 70 |
| One name `#home-ag`, 524 | 38 | 56 | 44 | 50 |
| Several filters `/Food #home-ag >50 fr`, 10 | 23 | 36 | 21 | 30 |
| Nearly everything `>0.01`, 19,535 | 124 | 138 | 139 | 161 |
| Half of everything `a`, 11,345 | 122 | 132 | 120 | 140 |

### Working in a search, in ms

| What | Before: median | worst | Final: median | worst |
|---|---|---|---|---|
| Move down in `/Food` | 30 | 44 | 32 | 48 |
| Hold Down for 100 rows in `/Food` | 553 | 689 | 46 | 153 |
| Change a note in `/Food` | over 5,000 | | 92 | 116 |
| Move down in `>0.01` | | | 32 | 33 |
| Hold Down for 100 rows in `>0.01` | | | 27 | 75 |
| Change a note in `>0.01` | | | 77 | 90 |
| Clear a mark in `/Food ?` | | | 75 | 78 |

The run before the fix stopped at the first note, which did not show within 5 seconds, so the rest has no number. The cause: while the end of the drawn matches was in sight, the list asked for more in every frame, each time counting from what it had asked for and not from what it showed. It could so draw all 4,014 matches at once. It now counts from the rows it shows.

**Left as it is:** every row that was scrolled to stays drawn. Changing notes was measured with about 1,600 rows drawn. After scrolling to the very end of 4,014 matches, one changed note took 3.3 s to show (measured once). The query is not the cause: SQLite reads 4,000 such rows in 15 ms. Drawing only the rows in sight would solve it. It is GitHub issue #34.

### A plain month against b57ef21 (before the milestone), in ms

Same data, the two builds in turn, two rounds: median (worst).

| What | b57ef21, round 1 | Final, round 1 | b57ef21, round 2 | Final, round 2 |
|---|---|---|---|---|
| Go to another month | 35 (37) | 35 (41) | 42 (52) | 42 (47) |
| Move down | 33 (33) | 32 (34) | 28 (33) | 29 (32) |
| Hold an arrow for 100 rows | 17 (32) | 19 (30) | 15 (32) | 18 (28) |
| Open the app on the month | 2360 (2406) | 2178 (2309) | 2122 (2193) | 2081 (2162) |

Opening the app takes over 2 seconds with this much data, as it did before the milestone.

### Also fixed here

During a search the month no longer shows while the answer is on its way (found by ticket 07). The list is empty for that moment. The workaround of ticket 07 is removed and its test kept.
