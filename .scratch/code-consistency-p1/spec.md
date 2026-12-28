# Code consistency, piece 1: dates and small helpers

Status: resolved

Piece 1 of `.scratch/code-consistency/audit.md`: entries 13 and 14. Its "Decisions" section holds, and "The test for every spec" there was applied to every part below: what failed it is under "Out of Scope" with the reason. Code layout and import rules: `docs/architecture.md`. Review rules: `CODING_STANDARDS.md`.

## Problem Statement

The same small job is written again in many places, so I cannot tell which way is the right one, and an agent that adds a feature copies whichever it sees first.

- A day is written as text in `shared/date`, and again by hand in ten other places: seven in the logic of the transactions feature, one in `src/db`, a second `dayText` with other arguments, and a month list of its own in the currencies feature. The rates therefore always say "5 Sep 2026", while the lists and the debts page say what the browser says, which in Chrome is "5 Sept 2026".
- A date text becomes a `Date` in five ways for the same purpose, some through local midnight and some through UTC.
- "Today" outside React is written out in three places.
- An amount with its currency code is joined by hand in about 16 places, beside two helpers that do the same for the signed and the unsigned form.
- A count gets its digit groups by hand on 11 lines.
- The sort order of names, with its comment on Turkmen letters, is declared four times.
- `{ id: string; name: string }` is written out on about 60 lines, and two different types are both called `Named`.

Nothing stops the next copy: no tool says that a helper exists.

## Solution

Each of these jobs gets one place in `src/shared`, every present copy moves to it, and lint refuses a new copy with a message that names the helper. The app looks and works as before, with one exception: a rate's date is written by the same code as every other date, so in September it reads as the other dates on the same screen do.

## User Stories

### What I see in the app

1. As the user, I want every date in the app to read exactly as it does today, so that this piece changes nothing I have to learn.
2. As the user, I want the date of a rate to be written like the dates on the lists and the debts page, so that September is not "Sep" in one place and "Sept" in another.
3. As the user, I want the days of the transactions list to keep "Today", "Yesterday" and the weekday name, with the month and the year beside them, as today.
4. As the user, I want the last-price hint to keep leaving out the year when it is the year of the line, as today.
5. As the user, I want "No USD rate on 20 Dec" to read as it does today when a transaction has no rate for its day.
6. As the user, I want every amount to keep its minus sign, its digit groups and its currency code, as today.
7. As the user, I want counts such as "1,204 selected" and "Last backup 1,000 days ago" to keep their digit groups, as today.
8. As the user, I want people, tags, events, shops, items and categories to stay sorted by the Turkmen alphabet without regard to case, on every page alike.
9. As the user, I want a count, a forgiven debt and an exported file to still carry the day on my device's calendar, not the UTC day.

### What I see in the code

10. As the developer, I want one file that holds every way a date is written, so that I can see which formats the app has before I add one.
11. As the developer, I want one function that turns a date text into a `Date` for writing it, so that local and UTC readings are not mixed.
12. As the developer, I want `today()` in `shared/date`, so that code outside React does not write `calendarDate(new Date())`.
13. As the developer, I want `useToday` to read the same `today()`, so that there is one definition of today.
14. As the developer, I want one helper for an amount with its currency code where the minus shows and the plus does not, beside the signed and the unsigned one, so that the three forms are told apart by name.
15. As the developer, I want one helper for a count with digit groups, so that the locale of the grouping is written once.
16. As the developer, I want one comparison of names, so that the sort order and the reason for it are written once.
17. As the developer, I want one `Named` type, so that a list of names is declared in one word and no two types share that name.
18. As the developer, I want the month list in the currencies feature gone, so that no feature builds a date text by itself.
19. As the developer, I want the transactions feature to keep its rules about dates (what "Yesterday" is, when a year is left out, how a period reads), and only the writing of a day to move, so that `shared` learns nothing about transactions.

### What keeps it so

20. As the developer, I want lint to refuse `toLocaleDateString`, `toLocaleString` and `Intl.Collator` outside `src/shared`, so that a new copy fails `pnpm check`.
21. As an agent, I want the lint message to name the helper to use, so that I fix it without searching.
22. As the developer, I want the rule to land with no exception and no disabled line, so that it means what it says.
23. As an agent that adds a feature, I want `docs/architecture.md` to say what `shared/date`, `shared/names`, `shared/money` and `shared/lib` now hold, so that I look there first.
24. As a reviewer, I want `CODING_STANDARDS.md` to say that a second way found in review is fixed together with its rule, so that the next divergence does not wait for an audit.
25. As the developer, I want every test to pass in both Bun and Vitest, so that the two engines' different short name for September breaks nothing.

## Implementation Decisions

### Dates, in `shared/date`

- **One conversion.** The function that makes a `Date` at local midnight from a date text, which the transactions logic has today, moves to `shared/date`. Every format goes through it, also the "20 Dec 2026" one, which today goes through UTC. The checked reading of typed text (`readCalendarDate`) stays as it is and stays the only way to read what a person typed.
- **Every format is one named function with no options**, all in the file that has the present ones, all `en-GB`. The present three stay. The formats that move in, by what they write:
  - "Sunday 20 December" (the heading of a day)
  - "Sun, 20 Dec 2026" (the date in the details)
  - "Sunday" (a day card)
  - "December 2026" (a day card)
  - "October" (a month tab)
  - "Oct" and "Oct 2026" (a period), as two functions
  - "20 Dec" (the last price, and the missing rate in `src/db`, which become one function)
- **The currencies feature uses the present "20 Dec 2026" function.** Its own function, its month list and that function's test go.
- **Rules stay in their feature.** "Today" and "Yesterday", the year that the last price leaves out, and how a period of two months reads stay in the transactions logic and call the shared formats. The last price chooses between "20 Dec" and "20 Dec 2026"; its private function no longer has the name of the shared one.
- **`today()`** returns today's calendar date on the device. `useToday` and the three utils (count a wallet, forgive a debt, export the matches) call it. The backup keeps its own `now`, because it needs the time as well. `logic` still takes `today` as a parameter.

### Small helpers

- **Amount with its code, minus shown and plus not:** one function beside the signed and the unsigned one in `shared/money`. Every place that joins the two into one text uses it, including the private amount component of the wallets feature. A place that styles the number and the code apart, or shows no code, stays.
- **Count with digit groups:** one function in `shared/lib`, for the 11 lines in the transactions and backup features.
- **Comparing names:** one function in `shared/names` that holds the collator and its comment. The four trees and lists (people with debts, list entries, items, categories) call it and keep their own extra order, such as built-in entries first.
- **`Named`:** one interface in `shared/names` with `id` and `name`. It replaces the inline type everywhere, in features and in `src/db`. The two present `Named` types go: the one that is a list becomes `Named[]`.

### Lint

Agreed in principle in the audit, and shown here before it is added. One new block in the ESLint config, for the source files outside `src/shared`, tests left out as in the present block:

```js
{
  selector: "CallExpression[callee.property.name='toLocaleDateString']",
  message: 'Write a date with a function of @/shared/date/calendar-date. Add a new format there.',
},
{
  selector: "CallExpression[callee.property.name='toLocaleString']",
  message: 'Use countText from @/shared/lib for a count, and @/shared/money for an amount.',
},
{
  selector: "NewExpression[callee.object.name='Intl'][callee.property.name='Collator']",
  message: 'Sort names with compareNames from @/shared/names.',
},
```

- The rule is `no-restricted-syntax`, which the config already uses for `select`, the date input and scrolling. A later block replaces the options of an earlier one for the same file, so the three present selectors are kept in one list that both blocks use.
- No new plugin and no disabled line. The rule lands in the same commit as the last migration it needs.
- The names in the messages are the names the helpers get; if a name changes while building, the message follows.

### Documents

- `docs/architecture.md`: the lines for `shared/date`, `shared/names`, `shared/money` and `shared/lib` say what was added, and one sentence says that dates, counts and name order are written only there, checked by lint.
- `CODING_STANDARDS.md`: one sentence at the top, that a second way found in review is fixed together with its rule, as a lint rule when it is mechanical. Nothing else: lint checks the rest of this piece.
- No ADR and no new skill.

### Order

Each step leaves `pnpm check` green: dates first, then the four helpers, then the lint rule and the documents. One branch and one pull request.

## Testing Decisions

- A good test here checks the text that comes out, not which function made it. The present tests of the transactions logic (day cards, days, months, period, details, last price), of the lists, the debts, the trees and the pages already assert these texts and orders. They stay as they are and must pass unchanged: that is the proof that nothing the user sees moved. A test changes only where the function it calls moved, and then it moves with the function.
- New unit tests sit beside each shared helper, in the manner of the present `calendar-date.test.ts` and `one-word.test.ts`:
  - each date format once, with a date whose weekday, month and year are all visible in the result
  - `today()` with the clock set, late at night, to show that it is the device's day and not the UTC day (prior art: the first test of `calendar-date.test.ts`)
  - the amount with its code: a negative, a positive and zero
  - the count: below and above a thousand
  - the name comparison: a Turkmen letter in its place, and case ignored
- The missing-rate text stays tested on real SQLite, where it is today.
- No test names September: Node writes "Sept" and Bun writes "Sep", and every test must pass in both.
- The lint rule needs no test of its own. It is proved by `pnpm check` passing with no copy left, and once by hand: a `toLocaleString` call typed into a feature file fails with the message.
- No e2e test and no story: nothing here needs a real browser, and no component changes its look.

## Out of Scope

Left out by "The test for every spec" (a change deletes more code than it adds or fixes a defect; a new shared part has three users today with the same needs and no option flags):

- **Names compared without case.** `a.toLowerCase() === b.toLowerCase()` and a helper call are the same length, so a helper deletes nothing.
- **`_` to space.** Six lines in one feature, and a helper would be no shorter.
- **One `Lists` type for the readers.** The seven types hold different lists, so one type would make each reader ask for lists it does not read. What they repeat is the inline `{ id, name }[]`, which `Named` removes.
- **Active only.** A helper is as long as the filter.
- **One table of marker prefixes.** The quick line and the search line have different markers in a different order, so one table would need a field that says where each applies.
- **Counting days.** Two users (the event timeline and the backup reminder), and both are right as they are.
- **Timestamps** (`new Date().toISOString()` in `src/db`), month arithmetic in the transactions logic, the colour of an amount by its sign, and a name looked up by its id: the audit did not settle them.

Also not here: everything of pieces 2 to 4, entry 11 (wording) and entry 12 (readers). `parse…` is not renamed.

## Further Notes

- **Changelog.** This is a spec, so its tickets add no lines, and the changelog session comes after the last ticket. One candidate line: a rate's date now writes September as the browser does ("5 Sept 2026" in Chrome), like every other date. Everything else is nothing the user can notice.
- **Where the audit's counts differ.** The audit says 8 direct date formats; with the currencies function and the private `dayText` there are 10 places. It says `{ id, name }` is on 30 lines; a fresh count gives about 60.
- **Rule against the architecture.** `docs/architecture.md` says that code one feature uses stays in that feature. Five of the moved date formats have one user. The audit's decision for entry 13 ("every date format and conversion in `shared/date`") and the lint rule with no exception both need them in `shared`, so the decision holds, and the architecture line for `shared/date` says so.
- `/retro` runs after this piece, as the audit says.
