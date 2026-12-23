# 11: Prove the milestone offline

**What to build:** One end-to-end test shows debts and the balance check working offline, by keyboard only and across a restart. Then the milestone is closed: its boxes ticked, the planning documents brought in step with what was built, and the prototype removed.

Spec: `../spec.md` (Testing Decisions, 4; Settled with variant B, 11; "Done-when lines and where they are proven"; "When this ships").

**Blocked by:** 03, 04, 07, 08, 10

**Status:** ready-for-agent

- [ ] One end-to-end test, with the network off and no mouse: enter `/debt @ali -500` and `/debt @ali +200`; see "owes you 300.00" on the Debts page and "Owed to you" on the Wallets page; settle through the form and see the debt gone; count a wallet with a difference and see its balance; restart the browser; give the correction an expense category and see the balance unchanged
- [ ] Every new shortcut (Debts, Count, Settle, Forgive) is listed in the command palette
- [ ] Every new screen is readable at phone width and works in light and dark
- [ ] Each done-when line of the milestone is proven where the spec says, and the boxes in the milestone file are ticked, with its common list in the milestones README checked
- [ ] The feature scope says: the debts list is a Debts page; Settle is a form prefilled with what is left; what Forgive asks for; how the day totals treat debt transactions and corrections
- [ ] The data model's table "What a row may hold, by kind" adds the refund mark, the "to finish" mark and a typed rate to what a debt transaction never has
- [ ] The architecture document's table of features names the new debts feature
- [ ] `pnpm check` passes
- [ ] The prototype branch `prototype/m09-debts` and its worktree are deleted, after asking the user
