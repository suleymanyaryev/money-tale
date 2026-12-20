# 10: Prove the milestone offline

**What to build:** One Playwright flow proves milestone 4 works with no connection and by keyboard alone, and survives a restart. The milestone is checked against its "Done when" list and the common list, the tables are marked as released, and the feature scope is brought in line with the page that was built.

Spec: `../spec.md` (Testing Decisions; Further Notes). Milestone: `docs/milestones/04-entering-single-lines.md`.

**Blocked by:** 02, 03, 04, 05, 06, 07, 08, 09

**Status:** ready-for-agent

- [ ] With the network off and by keyboard only: first start with a wallet, enter ten lines (among them a sum, a "Create …" item, a line with no category, an income line and a `date:` line), fix one in the grid and one in the details pane, delete one and undo
- [ ] Leave text in the quick line, set an earlier date and another wallet; after a browser restart the transactions, balances, date, wallet and text are as they were left
- [ ] Every item of the milestone's "Done when" list and of the common list in `docs/milestones/README.md` is checked off
- [ ] `transactions` and `items` are in the released list of the schema test
- [ ] The layout lines of "The entering place" in `docs/planning/feature-scope.md` say: a day-card list beside a pane, and the grid as the add form
- [ ] The existing e2e tests still pass
