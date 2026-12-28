# 01: Dates and `today()` in `shared/date`

**What to build:** Every date the app shows is written by a named function in `shared/date`, through one conversion from a date text to a `Date`. Nothing the user reads changes, except that the date of a rate is written like every other date. See "Dates, in `shared/date`" in `../spec.md`.

**Blocked by:** None (can start immediately)

**Status:** resolved

## Acceptance criteria

Each text is given for Sunday 20 December 2026, with today being that day unless said otherwise.

- [x] **The dates of the transactions feature read as today.** A transaction of 18 December 2026 is under a day card "Friday" with "December 2026". One of 19 December is under "Yesterday", one of 20 December under "Today". The heading of the day in "Reads as" says "Sunday 20 December". The details say "Sun, 20 Dec 2026". The first month tab says "October". A period typed as `period:2026-10` reads "Oct 2026", and `period:2026-06..2026-11` reads "Jun – Nov 2026". The present tests that assert these pass without a change to what they expect.
- [x] **The last price keeps its rule.** For a line of 20 December 2026, a last price of 3 December 2026 ends in "3 Dec", and one of 3 December 2025 ends in "3 Dec 2025".
- [x] **A missing rate reads as today.** Saving a USD transaction on 20 December 2026 with no USD rate on or before that day is refused with "No USD rate on 20 Dec", written by the same function as the "3 Dec" of the last price.
- [x] **A rate's date is written by the shared function.** A rate that starts on 20 December 2026 says "Since 20 Dec 2026." on its card and "from 20 Dec 2026" in the list of all rates, and its Delete button is named "Delete the rate from 20 Dec 2026". The currencies feature has no month list and no date function of its own, and the test of that function is gone.
- [x] **One conversion.** `shared/date` has the one function that makes a `Date` at local midnight from a date text, and every format there uses it, also "20 Dec 2026", which goes through UTC today. No file outside `shared/date` has a copy, and none builds a `Date` from a date text with `T00:00`. `readCalendarDate` is unchanged.
- [x] **Every format is a named function with no options**, in the file that has the present three. "Oct" and "Oct 2026" are two functions. No file outside `src/shared` calls `toLocaleDateString`.
- [x] **The rules stay in the transactions logic:** what "Today" and "Yesterday" are, when the last price leaves out the year, how two months read as a period. The private function of the last price no longer has the name `dayText`.
- [x] **`today()`.** With the device clock at 02:00 on 21 December 2026 in Ashgabat (UTC+5, still 20 December in UTC), `today()` returns `2026-12-21`. Counting a wallet, forgiving a debt and exporting the matches (`money-tale-transactions-2026-12-21.csv`) carry that day. `useToday` reads the same function. No file outside `shared/date` writes `calendarDate(new Date())`. The backup keeps its own `now`.
- [x] **Tests.** Each format has one unit test beside it, with a date whose weekday, month and year show in the result. `today()` has the late-night test above. No test names September: Node writes "Sept" and Bun writes "Sep". The tests pass in both `pnpm test` and `pnpm test:fast`.

## Notes

- A test changes only where the function it calls moved, and then it moves with the function.
- The lint rule that keeps this so is ticket 04.
- No changelog line here: the changelog session of the spec comes after ticket 04.

## Answer

- **`src/shared/date/calendar-date.ts`** holds `today()`, `dateOf` (the one conversion, at local midnight) and every format as a function with no options: `dayHeading`, `fullDayText`, `weekdayName`, `monthYearText`, `monthName`, `shortMonthName`, `shortMonthYearText` and `dayMonthText`, beside `dayText`, `weekdayText` and `dateTimeText`.
- The last price's private function is now `purchaseDay`. The currencies feature lost `formatDate`, its month list and its test.
- The code review found that the late-night test could not fail in `bun test`, which runs in UTC. That test and the first `calendarDate` test now pin the zone to Asia/Ashgabat, and both fail in Bun and in Vitest when the code takes the UTC day.
- `lists/logic/entries.ts` still reads `T00:00:00Z` to count days. It makes a number, not a `Date`, and the spec leaves counting days out.
