# 08: Prove it by keyboard alone

**What to build:** One end-to-end test in a real browser walks the main flow with no mouse, and the documents say what was built. This closes the feature.

Spec: `../spec.md` (Testing Decisions 3; Documents).

**Blocked by:** 04 (Plain keys only move, on Transactions), 05 (Tab stays in the pane), 06 (Panes on the other pages), 07 (The hint strip)

**Status:** resolved

- [x] One end-to-end test, by keyboard alone: open Transactions with the prefix, type a line in the quick line, move to the list, into the details and back, delete and undo with the prefix, step through the panes with `prefix Tab`, open another page
- [x] The test checks that `Ctrl+B` triggers nothing of the browser's and that typing a word with the list active changes nothing
- [x] No end-to-end test presses a plain key for a page, new, delete or undo
- [x] `docs/architecture.md` names the shared pane topic and says what the commands topic now holds
- [x] `pnpm check` passes, and `pnpm build && pnpm e2e` passes
- [ ] The spec's `Status:` is set to resolved (left to the coordinator, after code review)

## Comments

- The test is `e2e/keyboard-alone.test.ts`. It also checks that Enter on the last row of the grid keeps the edit and stays on the cell, not in the quick line.
- `Ctrl+B` is checked in the quick line (nothing typed, the caret not moved) and by the tab count and the address staying the same.
- The one plain `d` left in `e2e/entering-single-lines.test.ts` checks that it deletes nothing.
- Bug found while probing by keyboard: a row saved from an empty one (`Alt+R`) left the grid until the live query had it, and took the focus with it, so the next key was lost. The grid now gives the focus back when the row is drawn and nothing else has it. Test: "adds an empty row…" in `transactions-page.test.tsx`.
- `docs/architecture.md` already named `shared/panes` and the new contents of `shared/commands`; the wallets example now shows the panes and its missing files.
