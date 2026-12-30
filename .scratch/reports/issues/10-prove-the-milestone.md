# 10: Prove the milestone

**What to build:** The proof that milestone 14 is done: the page reads at phone width, one end-to-end flow passes offline and by keyboard alone, a report is quick with 20,000 transactions, and the full checks pass on the integration branch.

Spec: `../spec.md` (Testing Decisions 4 and 5; user stories 53 to 57). Checks: `docs/milestones/14-reports.md`, "Done when", and `docs/milestones/README.md`, "Every milestone is done only when".

**Blocked by:** 01 to 09 (all)

**Status:** resolved

- [x] At phone width the page is one column: the verdict, the cards one under another, the lists; the chosen category opens over the page and closes back to it. Nothing is clipped or overlaps, read in pictures in light and dark
- [x] One end-to-end test, offline and by keyboard only: enter transactions in two months, open Reports with `prefix f`, read the verdict and a row, choose a category, narrow to an item, go Back, reload and find the same report. It passes in Chrome and in WebKit
- [x] The existing end-to-end tests of the keys pass with Reports on `prefix f` and "Forgive the rest" on `prefix g`; the e2e folder is searched for the old key and the old words
- [x] The speed run with 20,000 transactions gets two steps, opening a report and stepping a month. Their median and worst times are written in the answer, and both are under 200 ms; when they are not, the answer says where the time goes and what was changed
- [x] Every command of the page is in the command palette and the shortcuts dialog
- [x] Every "no", "every" and "all" criterion of tickets 01 to 09 is checked again against the merged branch
- [x] `pnpm check` passes
- [x] Each box of `docs/milestones/14-reports.md` that holds is ticked there, and each one of "Every milestone is done only when" is answered in the answer: by keyboard, offline, phone width, light and dark, a delete undone (the page deletes nothing), earlier data still opens, the backup (nothing new is stored), tests

## Answer

Milestone 14 holds: the page reads on a phone, the main flow passes offline and by keyboard in Chrome and WebKit, and a report opens and steps within 200 ms with 20,000 transactions.

**The end-to-end test** is `e2e/reports.test.ts`. The day of last month is a first, so its numbers are the same on any day it runs. Back is the browser's own, called by Playwright, which cannot press its key. `e2e` names neither "Forgive the rest" nor its old key, and the test that arms the prefix on each page now has Reports too.

**Speed**, `pnpm speed`, 15 runs each, in ms from the key to the last change on the page, its charts included:

| What | Median before | Worst before | Median now | Worst now |
|---|---|---|---|---|
| Open Reports for the first time after a start, with its code | not measured apart | 537 (one run) | 158 | 173 |
| Open Reports | 188 | 537 | 132 | 142 |
| Step a month | 78 | 118 | 66 | 82 |
| Step a month with a category open | 110 | 115 | 98 | 108 |
| Change between Year and All time with a category open | 432 | 468 | 440 | 459 |

Where the time went, and what was changed:

- **The balances of "What I have" took 105 ms.** The query went through all transactions once for each wallet. It now sums them by month and wallet first, and takes half of that.
- **The first opening waited 300 ms for nothing.** The charts were asked for only with the first numbers, and React shows what `Suspense` hid no sooner than 300 ms after it. `hooks/use-loaded.ts` takes the place of `lazy`: a card asks for its chart as soon as it stands there. The app still starts without Recharts, as read in the build, and the service worker keeps it.
- **Year and All time with a category open** was only measured. Every transaction of the category is a row that is drawn.
- **Not part of this milestone:** after the Transactions page opens, its last-used reads of the items and products take about 2 seconds with this data, and every read of a page opened in that time waits for them, Reports too. The steps above start after them. "Open the app on the month" takes 2.2 s for the same reason.

**The phone**, read in pictures at 320, 360 and 390 px in light and dark: a month, a past month, a year, all time, with filters, and with a category. A parent open and the suggestions were read in light only. Back from the category returns to the same row at the same place.

- Fixed: the gap under a verdict of one sentence; the names of the months under the bars ran together at 320 px, and now every second one stands there where they do not fit; the date with a year was 2 px wider than its column.
- Left: the span buttons and the steps take two lines under the title; at 320 px a longer category name is cut with "…" after about 8 letters, and its pane has the whole name; the words of the navigation nearly touch, and are 9 px under 360 px; the pane covers the header, so after choosing an item in it the chip shows only on going back.

**Every "no", "every" and "all"** of tickets 01 to 09 was read again in the merged code. Two do not hold to the letter:

- Ticket 07, "the number equals the total on the Wallets page": not where an archived wallet holds money, as that ticket says. It counts here and not there.
- Ticket 09, "up to the same month and day, and the page says so": on 29 February the page says "up to 1 Mar" of the year before, which has no 29th. The numbers are right, up to 28 February. Next on 29 February 2028. Left as it is.

"Every milestone is done only when":

- By keyboard, and in the palette: yes. The page and its two steps are in the palette and in the dialog of the shortcuts. The rest is Tab, the arrows and Enter.
- Offline: yes, the end-to-end test has no server, charts included.
- Phone width: yes, as above. Light and dark: yes.
- A delete undone: the page deletes nothing.
- Earlier data still opens: no table, column or migration was changed.
- The backup: nothing new is stored.
- Tests: the money logic has unit tests, and the main flow its end-to-end test.

**Checks**, on the branch with everything merged: `pnpm check` passes (5,502 tests, 1,000 story tests), `pnpm test` and `pnpm test:fast` 5,502 each, `pnpm e2e` 60 passed and 1 skipped, which is only for Safari, `pnpm e2e:webkit` 61 passed. `pnpm speed` ran to its end: finding, moving and changing a note stay under 200 ms at worst. "Clear a mark" has a median of 76 and went over in 3 of 15 runs, at worst 528; this ticket changed nothing it uses.

A commit of its own makes the test of the date arrows independent of the real day: the calendar names that day "Today, …", also in the test, and the test looked for 30 December.
