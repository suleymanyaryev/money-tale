# 05: Where it ends

**What to build:** On the current month a second card says where the month will end, "About 4,600 by the end of the month, usual 4,300", over a line chart: this month day by day, a dashed line on to the forecast, and the usual month faint behind. The verdict of the current month now leads with it. This ticket brings in the chart library.

Spec: `../spec.md` (Implementation Decisions, "Numbers", "Charts"; user stories 2, 22 to 25, 49, 51). The look: branch `prototype/reports`, the second card of layout B.

**Blocked by:** 03 (The usual and the verdict)

**Status:** resolved

- [x] Recharts is added with pnpm. Its code is not in what loads when the app opens: it loads when Reports is first opened, and is cached for offline use with the rest. The answer names how that was seen in the build
- [x] The forecast is the expense so far plus the average, over the months of the usual, of what was spent after today's day of the month
- [x] The card and the chart show only on the current month. A past month has neither, and the other cards take the room
- [x] With no month before, there is no forecast and no card
- [x] The chart: the sum of the expense day by day up to today, solid; from today to the forecast at the month's last day, dashed; the usual month's sum day by day, faint. The three are told apart also without colour
- [x] The chart's colours come from the tokens and hold in light and dark; the story pictures are read in both
- [x] The chart has a name, takes focus, and shows the exact amount of a day on hover and by the arrow keys
- [x] The verdict of the current month leads with "On the way to about … this month, … more than usual." (or less, or "about as usual" within 5%), followed by the "So far" sentence
- [x] The three series come from the pure function of the report and are tested there; the chart is not tested for what it draws
- [x] Stories: the card over the usual, under it, and the verdict of the current month

## Answer

- **The sums:** `forecastOf` in `src/features/reports/logic/forecast.ts`, called by `reportOf`, gives `forecast: { end: { amount, usual }, days }`, or undefined where there is none. A day holds `date`, `spent` (up to today), `forecast` (from today on) and `usual`, each the sum since the first of the month. `sumsOf` moved from `report.ts` to `logic/sums.ts`, since both files use it.
- **The verdict:** the pattern `forecast` leads on the current month, in place of `comparison`. `comparison` lost its `usualDay` and the words "by day 18", which only the current month had. The card of the month still says "usual by day 18".
- **The card:** `components/forecast-card.tsx`, with the chart in `forecast-chart.tsx` and a legend. The solid line is thick, the forecast dashed and ends in a ring, the usual month thin and grey.
- **Loading, as seen in the build:** `pnpm build` puts Recharts in a chunk of its own, `forecast-chart-*.js` (417 kB, 118 kB with gzip), which `dist/sw.js` lists. In Chrome on the built app, the open app had not loaded that file. With the server then stopped, `prefix f` loaded it from the cache and drew the chart. The first load happens when a chart is first shown, so a first visit to a past month does not load it yet.

For tickets 06 and 07:

- **Loading:** put the chart in a file of its own that imports `recharts`, and load it with `lazy` in a `Suspense` inside a box of fixed height, as `forecast-card.tsx` does.
- **Name, focus, arrow keys:** `aria-label` on the chart element of Recharts. The library gives it the role `application`, a tab stop, and left and right from point to point. Its own Enter only hides and shows the amount, so 06 has to add moving to the month.
- **The amount:** `ChartTip` as the `content` of `Tooltip`. It is a `role="status"`, so a screen reader says it.
- **Colours and axes:** `chart-look.ts`, all from the tokens. `formatShort` writes the amounts of the axis.
- **Tests:** happy-dom has no sizes, so the page test replaces the chart file. The keys are tested in the story `ByArrowKeys`, in Chrome. A story waits for its chart in `play`, or `story:shot` takes the picture before the chart is there.

Readings that the spec does not settle:

- **A transaction dated after today** is in no number of the current month: not in the card, "So far you spent", the lists or the forecast, for which the usual rest of the month stands. This ticket left it in the first three, so that "So far" could be more than the forecast; ticket 06 changed that, as the user confirmed.
- **The dashed line** follows the usual rest of the month day by day, and is not one straight line, so each of its days has a real amount.
- **A day that the shown month does not have** (the 31st in November) counts on its last day. So on the last day of a shorter month the forecast can still be a little over what is spent, as the rule "what was spent after that day" gives.
- **Until the rows are read** the current month shows the card with no number. In a profile with no month before, it goes away once they are.
