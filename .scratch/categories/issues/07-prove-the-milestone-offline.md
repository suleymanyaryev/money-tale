# 07: Prove the milestone offline

**What to build:** One Playwright flow proves milestone 3 works with no connection and by keyboard alone, and survives a restart. The milestone is checked against its "Done when" list and the common list, and the table is marked as released.

Spec: `../spec.md` (Testing Decisions). Milestone: `docs/milestones/03-categories.md`.

**Blocked by:** 04 (Move a category and change its kind), 05 (Archive and bring back, with undo), 06 (Delete and merge, with undo)

**Status:** ready-for-agent

- [x] With the network off and by keyboard only: first start, open Categories with `c`, see the starting list, add a child, rename it, move it, merge, archive a group, delete and undo; after a browser restart the tree is as it was left
- [x] The existing e2e tests still pass with the new section
- [x] Every action is in the command palette and in the Settings list of shortcuts
- [x] The page is checked at phone width and in light and dark (an emulated phone is enough)
- [x] `categories` is in the released list of the schema test
- [x] The milestone's "Done when" boxes are ticked
- [x] `pnpm check` passes
