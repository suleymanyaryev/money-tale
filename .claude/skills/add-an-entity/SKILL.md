---
name: add-an-entity
description: Add an entity to `src/db`. Use when adding a table with its queries and writes, or a merge or a name check to one, for the reference module to copy and the tests it needs.
---

1. **Read** "Where SQL lives" and "Failed writes" in `docs/architecture.md`, "`src/db`" in `docs/code-map.md`, and "Data" in `AGENTS.md`.

2. **Copy the reference**, `src/db/named-lists.ts` with `src/db/named-lists.test.ts`, and `src/db/people.ts` with `people.test.ts` for an entity built on it. A name that transactions point at is a `NamedList`. Any other entity takes these from it:
   - A name is checked with `checkedName`, on adding and on saving.
   - A taken name is refused with `assertNameFree`, whose `table` type gains the new table. A name that is free under a narrower rule, such as within a parent or across two tables, gets a function on `assertUnique` under a name of its own.
   - A merge returns `{ row, move }`, and its undo takes both.
   - A query gives camelCase: a `parent_id` column is selected as `parentId`.

3. **Declare the table** in `src/db/schema.ts`. The test database and the backup take it from there.

4. **List a released table** in `src/db/schema.test.ts`, with its columns, once it is released as "Data" says.

5. **Test on real SQLite**, as `people.test.ts` does: each refusal, the delete and its undo, the merge and its undo.

Done when each bullet of step 2 holds for the entity and every test that step 5 names passes.
