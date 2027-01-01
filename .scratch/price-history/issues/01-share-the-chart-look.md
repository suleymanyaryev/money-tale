# 01: Share the chart look

**What to build:** A move with nothing visible. The look every chart shares (colours, grid, axes, the dot of the chosen point) and the tip shown on a point live inside the Reports feature today. The price chart will need them too, and one feature may not import another's inner files. They move to shared code, and the three Reports charts use them from there.

Spec: `../spec.md` (Implementation Decisions, "Chart", second point).

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] The chart look (today `chartColors`, `gridLook`, `xAxisLook`, `yAxisLook`, `activeDotLook`) and the chart tip (today `ChartTip`) are in `src/shared`, in a folder for charts, and know no feature
- [x] The three Reports charts that use them today (the forecast, the month bars, the wallets) import them from there. No copy stays in the Reports feature
- [x] The Reports charts look the same: story pictures of each chart taken before and after the move, in light and dark, do not differ
- [x] The tests and stories of the Reports feature pass unchanged, apart from import paths
- [x] `docs/code-map.md` names the new shared folder

## Answer

- `src/shared/charts/chart-look.ts` and `chart-tip.tsx` hold what was in the Reports feature. The forecast, the month bars and the wallets import them from there, and no copy stays.
- One rename: `chartColors.wallets` is now `chartColors.success`, after its token, since shared code knows no feature. The colour is the same.
- 44 story pictures, light and dark, before and after: 41 were identical at once. The other three, all of the month bars, differed by at most 5 of 255 levels in under 0.04% of the pixels, and each was identical in a later run. The old code differs from its own earlier pictures in the same way, so that is noise of the browser's drawing, not the move.
- `ChartTip` lists names with amounts only. The price chart's tip also needs a shop and a product, so its ticket has to extend it.
