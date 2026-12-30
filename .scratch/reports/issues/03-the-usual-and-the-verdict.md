# 03: The usual and the verdict

**What to build:** Each number on the card stands beside its **Usual** and the change from it, and a band above the card says in sentences how the month went: "You spent 4,600 and earned 5,300, which leaves +700. Spending was 300 more than usual."

Spec: `../spec.md` (Implementation Decisions, "Numbers"; user stories 1, 3 to 5, 8 to 11, 19 to 21). Rules: `docs/planning/feature-scope.md`, "Reports". The look: branch `prototype/reports`, the first card of layout B and the headline of layout D.

**Blocked by:** 02 (A Reports page with the month's numbers)

**Status:** resolved

- [x] The usual of a month is the average of the six months before it, an empty month counting as zero
- [x] Only months on or after the month of the profile's first transaction count: with two months before, the average is over two; with none, the card shows no usual and no change, and the verdict has no comparing sentence
- [x] A finished month is compared whole
- [x] The current month is compared with the usual up to today's day of the month, and the card says "by day 18". A usual month shorter than that day is taken to its last day
- [x] Income, Expense and Difference each show the usual and the change. More expense than usual is red and less is green; for income and the difference the colours are the other way round
- [x] The verdict of a finished month: what was spent, earned and left, then how spending compares with the usual
- [x] The verdict of the current month, until ticket 05 gives it its forecast: "So far you spent … and earned …, which leaves …", then the comparison by the same day
- [x] A difference within 5% of the usual reads "about as usual", in neither colour
- [x] The verdict is built from fixed patterns as data by a pure function, and the page only words it. Its sentences are full sentences
- [x] The read fetches the span the comparison needs once
- [x] Stories: the verdict of a finished month, of the current month and with no comparison; the card with a usual and without


## Answer

- **The report:** `reportOf(rows, { month, today, firstDate })` in `src/features/reports/logic/report.ts`. `income`, `expense` and `difference` are each `{ amount, before }`, with `before` undefined where there is no comparison. `usualDay` is today's day of the month on a current month with a usual. `verdict` is the list of sentences.
- **The change:** `changeOf` in `logic/compared.ts` gives `by` and `isAboutSame` (within 5%, the limit included). `changeColor` in `logic/change-color.ts` gives green, red or neither. The card and the verdict both use them.
- **The verdict:** `verdictOf` in `logic/verdict.ts` returns sentences as data, `totals` and `comparison`. `components/verdict-sentence-text.tsx` words them, and `components/verdict.tsx` is the band, with the first sentence as its headline.
- **The reads:** the page reads the rows of seven months once, with `reportRowsQuery`. A second small read, `firstTransactionQuery`, gives the date of the profile's first transaction of any kind, since the seven months cannot tell an empty month from one before the profile. Until both have answered, the card and the verdict show nothing.

For tickets 04 and 05:

- **04:** group the same rows by category inside `reportOf`: those of the month and those of the usual months up to `lastDay`, averaged as the usual is. The last sentence is a new pattern in `VerdictSentence`, pushed at the end of `verdictOf`, with its words in a new case of `verdict-sentence-text.tsx`. `ReportRow` and the read need the category's name, look and parent.
- **05:** the rest of the month is the rows of `usualMonths` after `lastDay`. The forecast is a new pattern, put before `totals` in `verdictOf`. On the current month it says how the month compares, so it takes the place of `comparison` there.

Readings that the spec does not settle:

- A month that has not begun, which a step can reach, has no comparison. Beside whole months it would only look cheap.
- On the current month a transaction dated after today is in no number, as the usual and the forecast stop at today too. This ticket first counted it; ticket 06 changed that, as the user confirmed. A month that has not begun still shows its numbers.
- "By day 18" stands once, beside the title of the card ("usual by day 18"), and at the end of the comparing sentence.
- On the card a change within 5% still shows its number, in neither colour. Only the verdict says "about as usual".
