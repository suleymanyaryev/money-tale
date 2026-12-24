# 05: One way to write a transaction row

**What to build:** nothing visible. The columns of a transaction are listed once for writing, so the next ticket adds its column in one place. Today they are written by hand in the insert, in the update, and in part again for transfers and for the undo of adding to a receipt.

Spec: `../spec.md` (Implementation Decisions, "The split of the database file"; user story 40).

**Blocked by:** None (can start immediately)

**Pull request:** B

**Status:** resolved

- [x] Inserting and updating a transaction share one list of columns
- [x] Changing a **Transfer** and undoing "Add to the open receipt" write through the same function, with no statement of their own for the same columns
- [x] A row of a transfer that did not change is still not written
- [x] What is stored after every write is the same as before. A difference that cannot be avoided in "updated at" is named under `## Comments`
- [x] The expectations of the existing database tests are unchanged
- [x] No generic layer for other tables is added
- [x] `pnpm check` passes

## Comments

- `insertRow` and `writeRow` take their columns from the schema, so a new column needs only `schema.ts` and the `Database` type to be written. The type check then asks `newRow` and `insertTransaction` for its value.
- `writeRow` writes every column but the id, also `receipt_id` and `position`. Give it the row as it is stored now with the changes on top, not a row read before the write moved it.
- "Updated at" is stored as before.
