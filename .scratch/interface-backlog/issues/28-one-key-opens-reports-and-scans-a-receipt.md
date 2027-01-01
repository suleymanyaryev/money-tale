# 28: One key opens Reports and scans a receipt

**Type:** task

**Category:** bug

**Status:** resolved

**Blocked by:** None

`Ctrl+B`, then `F` is both "Reports" and "Scan a receipt". On Transactions the scan wins, so you can't open Reports from there by its key. The scan moves to `M`.

Found while building the price history. It shipped in 0.3.0. The user chose `M`.

## What the code does today

- `src/app/sections.ts` gives Reports `prefix f`, and `scan-receipt` in `src/features/transactions/commands.ts` has it too.
- `e2e/reports.test.ts`, "reviews a month, a category and an item", fails because of it, on main too. `e2e/twenty-thousand.speed.ts` presses the same key.
- `prefix m` had no command on the Transactions page when this was written. Merge uses it on other pages.

## Acceptance criteria

- [x] `prefix f` opens Reports from every page, Transactions too
- [x] `prefix m` on Transactions scans a receipt, and nothing else there uses it, also while a receipt or a proposal is open
- [x] A test fails when a page's command has the key of a section
- [x] The palette, the shortcuts dialog, the docs and the e2e tests name the new key
- [x] `pnpm e2e` passes
- [x] `CHANGELOG.md` has a line under Changed

## Answer

Built as GitHub issue #115. `scan-receipt` is on `prefix m`. `src/app/shortcuts-dialog.test.tsx` has the test "gives no command the key that opens a section". The docs named no key for the scan, so only `CHANGELOG.md` changed. `pnpm check` and `pnpm build && pnpm e2e` passed (73 passed, 1 skipped).
