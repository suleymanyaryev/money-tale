# 15: Quick deletes and edits of a row that is being saved

**What to build:** a new row of the grid that I delete while it is being saved is deleted, with undo, and two quick edits of its More cell are both kept. Today the row goes from the grid but the transaction stays saved.

Spec: `../spec.md` ("The four bugs", "New grid rows"). Both were found while that spec was built and are older than it.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Deleting a new row while it is being saved, or after it was saved and before the grid shows the saved row, deletes the transaction. The test fails before the fix
- [x] The message offers undo, which brings the transaction back
- [x] A row whose saving is refused after the delete is only dropped
- [x] Deleting a row that was never saved still only drops it, with no undo
- [x] Start with a test in which More is edited twice, the second time before the screen shows the first edit. This one was only found by reading. If it fails, both edits are kept. If it cannot be made to fail, write that under `## Comments` and leave the code alone
- [x] `pnpm check` and `pnpm build && pnpm e2e` pass

## Answer

**Deleting.** Deleting a new row now waits for the keeps of that row that are under way (`savedIdOfNewRow` in `utils/edit-cell.ts`). A row that is saved by then is swapped for its saved row and deleted like any other, so the message offers undo and undo puts it back in its place in "Just entered". A row that is not saved, also one whose saving was refused meanwhile, is only dropped, with what it refused. The row stays in the grid for the moment the saving takes.

**More edited twice.** The test failed: the second text was typed in an editor that did not show the first keep yet, and More is read whole, so it cleared what the first had kept. `typedInMore` in `logic/cell-value.ts` now keeps only the values that differ from the text the screen showed, and only while the screen is behind the last keep. Otherwise More is read as before.

Five tests in `pages/transactions-page.test.tsx`, under "a new row of the grid while it is saved". The three for deleting and the one for More failed before the fix. The one for a row that was never saved passed before and after.

`pnpm check` passes. `pnpm build && pnpm e2e` passes with 3 workers, in Chrome and WebKit. With the default number of workers three WebKit tests timed out under load on this laptop, and passed when run alone.

