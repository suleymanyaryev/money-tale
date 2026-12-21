# 08: Prove the milestone offline

**What to build:** One end-to-end test proves milestone 5 in a real browser with no connection: from the quick line I create a person and a tag with "Create …", save a line with two people and two tags, see both in its day-card row, merge two people on the Lists page and see one link left on a transaction that had both. Then the "Done when" boxes of the milestone are ticked.

Spec: `../spec.md` (Testing Decisions, 4). Milestone: `docs/milestones/05-people-events-tags-and-shops.md`.

**Blocked by:** 05 (Fix people, tags, event and shop in the grid and the details pane), 07 (Tags, Events and Shops tabs)

**Status:** ready-for-agent

- [ ] An e2e test runs the flow above offline, beside the earlier milestones' flows
- [ ] `@wife potato 5` reads the person and the item (covered by a test)
- [ ] A new person, event, tag or shop is created only through "Create …" (covered by tests)
- [ ] `pnpm check` passes
- [ ] Every "Done when" box in `docs/milestones/05-people-events-tags-and-shops.md` is ticked
