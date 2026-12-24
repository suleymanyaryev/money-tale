# 02: Undo of an item merge respects later changes

**What to build:** undoing the merge of two **Items** brings back the merged item with what was moved from it, and leaves alone what I changed since. Today it overwrites a transaction that I gave another item after the merge.

Spec: `../spec.md` (The four bugs, "Undo of an item merge"; user stories 5 and 6).

**Blocked by:** None (can start immediately)

**Pull request:** A

**Status:** resolved

- [x] After a merge, a transaction with no **Product** that was given a third item keeps that item when the merge is undone. The test fails before the fix
- [x] A product that was moved to a third item after the merge stays there, with its transactions
- [x] Everything else goes back to the merged item, as today
- [x] It works the way the undo of merging products and units does already
- [x] Tests on real SQLite cover the three cases
- [x] `pnpm check` passes
