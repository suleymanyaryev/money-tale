# PROTOTYPE: the merge with two and three databases

Throwaway. It answers ticket 01 of `.scratch/sync-between-devices/`: does "last write wins per row" keep devices equal and the data valid, and do our triggers hold on PowerSync's real tables? Never merge this branch.

Run from the repository root, with the versions of `mise.toml`:

- **Random edits:** `SEEDS=1000 pnpm vitest run --silent=false --project unit src/db/prototype-sync-merge/fuzz.test.ts`. Two devices get batches in random order with repeats, three read one numbered list. A failure names its seed: rerun it with `FIRST=<seed> SEEDS=1`.
- **Conflict cases:** `pnpm vitest run --silent=false --project unit src/db/prototype-sync-merge/scenarios.test.ts`
- **A real browser, and the snapshot times:** `bun src/db/prototype-sync-merge/browser/run.ts chromium` (or `webkit`)

## For agents

Options of the random edits, as environment variables:

- `RULES=spec`: only the rules of `spec.md` and issue #38, without what had to be added
- `SET='{"saveVersion":false}'`: the fixed rules with one turned off. The names are in `Rules` in `sync-core.ts`
- `DEVICES=2` or `3`, `ORDER=1` (two devices read in order too), `TORN=1` (one row at a time), `SKEW=1` (clocks an hour apart each way), `SAVES=80`

Files: `sync-core.ts` is the merge. `sim-device.ts` copies PowerSync's tables and triggers for node:sqlite and checks the data. `random-edits.ts` drives the app's own write code. `browser/probe.ts` prints what PowerSync creates, and `browser/slowest.ts` times the queries of one merge.

Known failure, left as it is: two devices with batches out of order end equal, but 5 of 1000 seeds leave a debt without a person (287, 333, 378), so that test fails. In order none do.
