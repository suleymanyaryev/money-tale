# 04: Editing a new grid row while it is being saved

**What to build:** I can go on typing in a new row of the grid while its first amount is being saved. Both values end up in one transaction, and a value that was refused stays in its cell, marked, once the row is saved.

Spec: `../spec.md` (The four bugs, "New grid rows"; user stories 9 and 10).

**Blocked by:** None (can start immediately)

**Pull request:** A

**Status:** resolved

- [x] Start with tests of the Transactions page in which a second cell is kept after the row was saved, once before the screen shows the saved row and once just after the swap
- [x] If they fail, a later edit changes the saved transaction: no second transaction, nothing lost. If none can be made to fail, write that under `## Comments` and leave this part of the code alone
- [x] A value refused in the new row is still in its cell, marked with its reason, after the row is saved and swapped. The test fails before the fix
- [x] The same holds for a new row in an open **Receipt**, as far as the line stays in the grid
- [x] The keyboard stays on the row through the swap, as today
- [x] `pnpm build && pnpm e2e` passes
- [x] `pnpm check` passes

## Comments

- The bug was reproduced: the second edit made a second transaction, or was lost. Text typed in another cell was also lost at the swap, as the row got a new key.
- `afterLastEdit` waits for the earlier keeps of a new row (`newRowKeeps`) and then gives the saved row. It finds it by `useBatch`'s `swapped` once the grid has swapped it. The slip's header is left out of `newRowKeeps`, although it is no saved row either.
- Not changed, found by reading only: deleting a new row while it is being saved, or before the swap, only drops it from the grid, and the transaction stays saved.
