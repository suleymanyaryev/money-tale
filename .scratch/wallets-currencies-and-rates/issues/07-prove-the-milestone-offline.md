# 07: Prove the milestone offline and close it

**What to build:** The whole of milestone 2 is shown to work in a real browser with no connection and after a restart, and its tables are marked as released.

Spec: `../spec.md` (Testing Decisions, Further Notes). Lists: "Done when" in `docs/milestones/02-wallets-currencies-and-rates.md` and "Every milestone is done only when" in `docs/milestones/README.md`.

**Blocked by:** 04 (Show balances and the total at today's rate), 05 (Put the wallets in my own order), 06 (Archive, delete and undo)

**Status:** ready-for-agent

- [ ] One Playwright test runs offline: first start with TMT, a TMT wallet and a USD wallet, the message about the missing rate, a USD rate, the correct total, a move
- [ ] After a browser restart the order, the balances and the total are the same and the question is not asked again
- [ ] The new pages do not scroll sideways at phone width
- [ ] `wallets`, `rates` and `data_settings` are on the released list in the schema test, with exactly the columns the milestone names
- [ ] `GLOSSARY.md` no longer says that the main currency is TMT, only that the user chooses it at first start
- [ ] `docs/architecture.md` matches the features that now exist
- [ ] Every point in both lists is checked in the running app and ticked in the milestone file. A point that fails is reported, not ticked
- [ ] `pnpm check` passes, and `pnpm build && pnpm e2e` passes
