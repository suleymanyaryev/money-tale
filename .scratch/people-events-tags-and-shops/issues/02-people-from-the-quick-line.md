# 02: People from the quick line

**What to build:** I can say who a transaction is for or from. `@wife @son chocolate 20` saves one line with the people Wife and Son. While I type after `@`, suggestions show from the people list, and an unknown name offers "Create …", which keeps the letter case I typed (`@My_wife` creates "My wife"); Enter never takes it unless I moved onto it, Tab takes it directly. The same person typed twice is kept once, with a warning in "Reads as" that never stops Enter. "Reads as" gains a People row. The saved line shows `@Wife @Son` in its day-card row's smaller line, in the batch grid's People column and in the details pane, and "As a quick line" includes them. Deleting the transaction removes its people links, and undo brings them back. This is the tracer bullet for link tables: tags follow the same path.

Spec: `../spec.md` (Tables; Database functions: Every list, Transactions; The quick-line reader; Suggestions; The Transactions page). Rules: "People, events, tags and shops" and "Quick line" in `docs/planning/feature-scope.md`. ADR 0003 (link rows).

**Blocked by:** 01 (Marker names are one word, with `_` for a space)

**Status:** ready-for-agent

- [ ] The `people` table (`name`, `created_at`, `updated_at`) and the `transaction_people` table (`transaction_id`, `person_id`, own id) exist, local-only, with indexes on both link columns; both are in the released list of the schema test
- [ ] Adding a person trims the name and refuses an empty one or one used already in any letter case
- [ ] Adding a transaction takes person ids, writes one link row per person in the same write transaction, stores a repeated id once, and refuses a person that does not exist
- [ ] Deleting a transaction deletes its links in the same write transaction; restoring puts them back with their ids, and is refused, naming the person, when one was deleted since
- [ ] The month and batch queries return each transaction's people
- [ ] The reader reads `@` with `_` for spaces, any number per line; an unknown name is unreadable with "Pick one, or choose Create …"; a repeat is kept once with the warning "@wife twice, kept once"
- [ ] `@` no longer says it comes in milestone 5
- [ ] Suggestions after `@` come from the people list, with "Create …" for an unknown name; taking one writes the name with `_`
- [ ] "Reads as" shows People with the source "typed", and the warning line above the red lines
- [ ] The day-card row, the batch grid's People column and the details pane show the people in quick-line notation; "Stored as" says how many are linked; "As a quick line" includes them and reads back to the same fields
- [ ] Tests on real SQLite cover names, add with people, a repeat, an unknown person, delete and restore with links; pure tests cover the reader, suggestions and write-back; a page test covers "Create …" for a person by Tab and by moving onto it, never by a plain Enter
