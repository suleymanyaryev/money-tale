# 03: Tags from the quick line

**What to build:** I can label a transaction with tags for what no other field says. `@wife @son #home-ag #gift chocolate 20` saves one line with two people and two tags, and its row shows both. Tags work exactly as people do from ticket 02: `#` with `_` for spaces, any number, suggestions and "Create …", a repeat kept once with a warning, a Tags row in "Reads as", the Tags column in the grid, a row in the details pane, and the quick line written back. No check stops a tag that is named like a category, item, person, event or shop.

Spec: `../spec.md` (Tables; Database functions; The quick-line reader; The Transactions page). Rules: "People, events, tags and shops" in `docs/planning/feature-scope.md`.

**Blocked by:** 02 (People from the quick line)

**Status:** ready-for-agent

- [ ] The `tags` table (`name`, `created_at`, `updated_at`) and the `transaction_tags` table (`transaction_id`, `tag_id`, own id) exist, local-only, indexed, and are in the released list of the schema test
- [ ] Adding a tag follows the name rules of the other lists, and allows a name that another list uses
- [ ] Add, delete and restore of a transaction handle tag links as they handle people links; restore is refused when a tag is gone
- [ ] The reader reads `#` with `_` for spaces, any number per line, with the same unknown and repeat rules as `@`; `#` no longer says it comes in milestone 5
- [ ] Suggestions and "Create …" work after `#`
- [ ] "Reads as", the day-card row, the grid's Tags column and the details pane show the tags as `#home-ag`; the written-back quick line includes them
- [ ] Done when: a line with two people and two tags is saved from one quick line and shows both in its row (page test)
- [ ] Tests on real SQLite and pure tests mirror those of ticket 02 for tags
