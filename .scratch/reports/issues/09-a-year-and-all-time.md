# 09: A year and all time

**What to build:** The **Report period** control gets Year and All time beside Month. A year reads against the year before. All time has no comparison, so with the filter `^Ramadan_2026` the user sees what the event cost in total and by category.

Spec: `../spec.md` (Implementation Decisions, "Numbers", "Shape"; user stories 25, 35, 45, 46). Rules: `docs/planning/feature-scope.md`, "Reports". The look: branch `prototype/reports`, the control of layout B.

**Blocked by:** 06 (The chosen category), 07 (What I have), 08 (Narrow a report with filters)

**Status:** resolved

- [x] The control switches between Month, Year and All time by mouse and by keyboard, and the choice is in the address. Going from a month to Year shows that month's year, and back shows the month last shown
- [x] In Year, the step keys go to the previous and the next year
- [x] A finished year is compared with the whole year before: the card, the verdict ("In 2026 you spent … Spending was … more than in 2025."), and the list, whose rows show the year before in place of the usual
- [x] The current year is compared with the year before up to the same month and day, and the page says so
- [x] A year whose year before has no transaction shows no comparison, and is ordered by amount
- [x] A year has no forecast. Its pane shows the 12 months of that year as bars, with no usual line, and choosing a month goes to that month as a Month report
- [x] "What I have" shows the month ends of the shown year, up to today in the current one
- [x] All time: the verdict is only what was spent, earned and left; the card shows no comparison; the list is ordered by amount with bars against the largest row; there is no forecast; the pane has no bars
- [x] All time: "What I have" shows every month end since the profile's first transaction
- [x] The corrections line works in a year and in all time as in a month
- [x] An event filter with All time shows the event's total and its categories, and the pane of a category lists exactly its transactions of the event
- [x] The span fetched is two years for a year and everything for all time, in one read
- [x] Stories: the verdict of a year, of an unfinished year and of all time

## Answer

The header has radio buttons Month, Year and All time before the steps: one Tab stop, changed by left and right, as the tabs of the Categories page.

- **The address:** `?span=year&year=2025` and `?span=all`. `month` stays beside them, to come back to, and Month drops `year`. `periodOf` in `logic/report-period.ts` makes a `ReportPeriod` of it. Changing the span takes the place of the history entry, as a step does. A month chosen in a chart pushes one.
- **The keys:** `prefix [` and `prefix ]` step the year in Year and cannot be used in All time, where the two buttons are dimmed. The commands are called "Reports: previous month or year" and "Reports: next month or year", and their ids `previous-report-period` and `next-report-period`.
- **The sums:** `reportOf` takes a `ReportPeriod` with today and the first date. `comparedTo` took the place of `usualDay`: the usual, or the year before, with the last day that is compared. `logic/comparison-words.ts` words it for the card, the lists, the pane and the verdict. A `Compared` holds what the amount is set beside in `before`: the usual of a month, or the year before.
- **The read:** moved to `hooks/use-report-rows.ts`. A month reads what it did before. A year reads two years once, and all time everything once.
- **What I have:** `chartedMonths` takes the period. With more than 12 points the axis names the years too.

A transaction dated after today, by a walk through on 18 December with one of 40 dated 25 December:

- **The month and the current year** leave it out of every number, the lists and the pane. So does the comparison, which stops on 18 December of the year before.
- **All time counts it**, in the totals, its category and the pane. There is no "so far" and no forecast that it could contradict. With an event filter the total is that of the search, and a trip paid ahead costs what it costs. "What I have" counts it in the point of today too. So on that day All time can be more than its years added up. The user confirmed it. To leave it out there as well, change `upToToday` in `logic/report.ts`.

Readings that the spec does not settle:

- **No comparison** is decided by the transactions the report would compare with: none in the year before (up to the same day, in the current year, and under the filters) means no comparison. Corrections do not count for this, as no compared number has them. A year before with only income is compared. So a profile that began in November has none until November of the next year, and an item first bought this year has no "2025: 0" beside it. A month keeps its rule, where an empty month counts as zero.
- **The words:** "2025: 4,200" in place of "usual 4,200", with a colon, so that the year is not read as part of the amount. The current year says "2025 up to 18 Dec" on the card and above the list, and "more than in 2025 up to 18 Dec" in the verdict. Its first sentence is "So far in 2026 you spent …". Within 5% it is "about the same as in 2025".
- **The bars of a year** are all in the colour of the shown month, as all are in the report. Months still to come are at 0.
- **A year that has not begun** has its numbers and no comparison, and "What I have" then shows the current year, as a month does.
- **In January** the current year has one point in "What I have", so no change since then is named.
- In All time the dates in the pane have their year.

Seen in Chrome on the built app with 20,000 transactions, at 1280, 390 and 320 px, one run each on a laptop in use: Month to Year 135 ms, Year to All time 264 ms, a category of 3,205 transactions opened in All time 218 ms. With that category open, changing between Year and All time took 320 to 583 ms, as every transaction is a row in the page. A step of a month with a category open took 110 ms.
