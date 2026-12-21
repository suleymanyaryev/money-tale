# 07: Tags, Events and Shops tabs

**What to build:** The Lists page gets its other three tabs, as child routes `/lists/events`, `/lists/tags` and `/lists/shops`, opened on the page with `e`, `g` and `o` and from the palette. Each works like People: use counts, rename, latest transactions, Merge and Delete with undo. Tags merge like people, by link rows. Events and shops merge by moving each transaction's event or shop. An event's pane also has a start date and an end date, each optional, and a timeline of the year that shows its range and today; with a start and no end it runs on to today ("2 Nov 2026 → goes on"), and with no dates it says so. The end can never be before the start.

Spec: `../spec.md` (The Lists page; Database functions: Every list, People and tags merge, Events and shops merge).

**Blocked by:** 03 (Tags from the quick line), 04 (Events and shops from the quick line), 06 (The Lists page with People)

**Status:** ready-for-agent

- [ ] The three child routes exist under `/lists`; `e`, `g` and `o` open them on the page, and palette commands open them from anywhere
- [ ] Tags: rename, merge by link rows with one link left on a transaction that had both, undo, delete refused when used
- [ ] Events and shops: rename, merge moving the column and its undo moving exactly those transactions back, delete refused when used
- [ ] Saving an event sets or clears each date on its own, and refuses an end before the start
- [ ] The event pane shows the timeline for no dates, a start only, an end only and both
- [ ] Done when: an event can have a start date, an end date, both or neither, and the end is never before the start
- [ ] Tests on real SQLite cover each merge and its undo, the date rules and delete refused; the event pane gets stories for no dates, a start only and both; a page test covers switching tabs by key and by link
