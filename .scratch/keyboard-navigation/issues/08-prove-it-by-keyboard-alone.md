# 08: Prove it by keyboard alone

**What to build:** One end-to-end test in a real browser walks the main flow with no mouse, and the documents say what was built. This closes the feature.

Spec: `../spec.md` (Testing Decisions 3; Documents).

**Blocked by:** 04 (Plain keys only move, on Transactions), 05 (Tab stays in the pane), 06 (Panes on the other pages), 07 (The hint strip)

**Status:** ready-for-agent

- [ ] One end-to-end test, by keyboard alone: open Transactions with the prefix, type a line in the quick line, move to the list, into the details and back, delete and undo with the prefix, step through the panes with `prefix Tab`, open another page
- [ ] The test checks that `Ctrl+B` triggers nothing of the browser's and that typing a word with the list active changes nothing
- [ ] No end-to-end test presses a plain key for a page, new, delete or undo
- [ ] `docs/architecture.md` names the shared pane topic and says what the commands topic now holds
- [ ] `pnpm check` passes, and `pnpm build && pnpm e2e` passes
- [ ] The spec's `Status:` is set to resolved
