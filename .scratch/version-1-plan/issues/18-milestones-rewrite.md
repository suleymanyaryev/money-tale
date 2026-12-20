# Milestone order and rewrite

Type: grilling
Status: open
Blocked by: 16, 17

## Question

In what order is version 1 built, and what does each milestone deliver?

Fixed so far: receipt scanning comes after all other recording features; MoneyLover import is last. Decide where daily use starts, then rewrite `docs/milestones/` with user stories, exclusions and a "done when" list per milestone, and update the agreed rules in its README.

From "Write the data model document": `docs/planning/data-model.md` lists every table. A milestone releases only the tables its features need; a table or column is added to the released list in `src/db/schema.test.ts` when its milestone ships. The built-in categories and measures have fixed ids and are seeded with the first milestone that uses them.
