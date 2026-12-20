# 06: Delete and merge, with undo

**What to build:** I delete a category I do not need, and I merge one into another of the same kind; the one I merge goes away and the kept one stays as it is. Both are refused for a category with children, with the reason. A message with Undo follows each at once, with no confirm dialog.

Spec: `../spec.md` (Screen, Database functions: Merge, Delete, Undoing a delete or a merge).

**Blocked by:** 03 (Add and edit a category)

**Status:** ready-for-agent

- [ ] Delete in the pane and in the palette removes the category; one with children, archived ones included, is refused with the reason
- [ ] Merge opens a "Merge into" select in the pane with the active categories of the same kind, on either level; the button names the kept category; the palette command opens and focuses the select
- [ ] The database code refuses a merge across kinds, into itself, into an archived category, and of a category with children; the message says to move or merge the children first
- [ ] After a merge the kept category is chosen
- [ ] Undo of a delete or a merge puts the same row back with its id and times
- [ ] An undo is refused with a message when the name is used again, or the parent is gone, archived, no longer top-level or of another kind
- [ ] Tests on real SQLite cover both actions, every refusal, the undo and each refused undo
- [ ] The category pane has a story for merging
