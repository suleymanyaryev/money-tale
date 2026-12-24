# 07: One way to delete

**What to build:** deleting and undoing work as before, but one transaction, one **Transfer** and a **Selection** go the same way. Undo opens the receipts of the lines it brings back, whichever way they were deleted.

Spec: `../spec.md` ("One way to delete"; user stories 29, 30 and 38).

**Blocked by:** None (can start immediately)

**Pull request:** C

**Status:** resolved

- [x] The list, the grid and the selection all delete and restore through the functions that take many
- [x] The separate public functions that delete and restore one transaction or one transfer are gone, with the lookup of the transfer before them
- [x] The messages are the same: "Transaction deleted.", "Transfer deleted." for one transfer, and the count for more
- [x] Undo puts rows back in their place in the grid, and brings back a **Receipt** whose last **Line** went, open if it was open
- [x] Undo unfolds the receipt of every line it brings back, for one and for many
- [x] The keyboard goes to the neighbour of a deleted row, as today
- [x] Deleting a row that was never saved only drops it, as today, and the undo of an added row is not touched
- [x] Each case of the removed functions' tests is covered by a test of the functions that stay
- [x] `pnpm build && pnpm e2e` passes
- [x] `pnpm check` passes

## Comments

- Two things change on screen, both as the spec says: a **Selection** of one **Transfer** says "Transfer deleted." (it said "Transaction deleted."), and undoing a selection unfolds the receipts of its lines.
- The screens share `utils/delete-rows.ts`. A new test for a delete mocks `deleteMany` and `restoreMany`.
- Deleting a half of a transfer that has gone now says "The transaction no longer exists." also in the database tests, as the screens did already.
