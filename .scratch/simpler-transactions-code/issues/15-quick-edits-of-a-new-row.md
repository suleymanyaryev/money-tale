# 15: Quick deletes and edits of a row that is being saved

**What to build:** a new row of the grid that I delete while it is being saved is deleted, with undo, and two quick edits of its More cell are both kept. Today the row goes from the grid but the transaction stays saved.

Spec: `../spec.md` ("The four bugs", "New grid rows"). Both were found while that spec was built and are older than it.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Deleting a new row while it is being saved, or after it was saved and before the grid shows the saved row, deletes the transaction. The test fails before the fix
- [ ] The message offers undo, which brings the transaction back
- [ ] A row whose saving is refused after the delete is only dropped
- [ ] Deleting a row that was never saved still only drops it, with no undo
- [ ] Start with a test in which More is edited twice, the second time before the screen shows the first edit. This one was only found by reading. If it fails, both edits are kept. If it cannot be made to fail, write that under `## Comments` and leave the code alone
- [ ] `pnpm check` and `pnpm build && pnpm e2e` pass
