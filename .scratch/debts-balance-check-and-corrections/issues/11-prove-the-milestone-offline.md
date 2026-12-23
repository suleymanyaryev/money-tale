# 11: Prove the milestone offline

**What to build:** One end-to-end test shows debts and the balance check working offline, by keyboard only and across a restart. Then the milestone is closed: its boxes ticked, the planning documents brought in step with what was built, and the prototype removed.

Spec: `../spec.md` (Testing Decisions, 4; Settled with variant B, 11; "Done-when lines and where they are proven"; "When this ships").

**Blocked by:** 03, 04, 07, 08, 10

**Status:** resolved

- [x] One end-to-end test, with the network off and no mouse: enter `/debt @ali -500` and `/debt @ali +200`; see "owes you 300.00" on the Debts page and "Owed to you" on the Wallets page; settle through the form and see the debt gone; count a wallet with a difference and see its balance; restart the browser; give the correction an expense category and see the balance unchanged
- [x] Every new shortcut (Debts, Count, Settle, Forgive) is listed in the command palette
- [x] Every new screen is readable at phone width and works in light and dark
- [x] Each done-when line of the milestone is proven where the spec says, and the boxes in the milestone file are ticked, with its common list in the milestones README checked
- [x] The feature scope says: the debts list is a Debts page; Settle is a form prefilled with what is left; what Forgive asks for; how the day totals treat debt transactions and corrections
- [x] The data model's table "What a row may hold, by kind" adds the refund mark, the "to finish" mark and a typed rate to what a debt transaction never has
- [x] The architecture document's table of features names the new debts feature
- [x] `pnpm check` passes
- [ ] The prototype branch `prototype/m09-debts` and its worktree are deleted, after asking the user

## Comments

- The prototype box is still open: the user agreed on 2026-12-23 to delete the branch `prototype/m09-debts` and its worktree, but a dev server of theirs still runs from it.
- The history table on the Debts page was wider than its box at a window width of 1280. "Balance after" now wraps and the cells have less padding. On a phone the table still scrolls sideways inside its box; the page itself does not.
- The story tests did not fail on an empty Vite cache but on an older one: Vite then does not look for dependencies again, so the first story that uses one (here `@tanstack/react-router`) makes it reload during the run. The story projects now look for them on every run (`optimizeDeps.force` in `vitest.config.ts`).
