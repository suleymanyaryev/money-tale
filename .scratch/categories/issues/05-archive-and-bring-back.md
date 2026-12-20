# 05: Archive and bring back, with undo

**What to build:** I archive a category I no longer use; archiving a group archives its children. It leaves the tree and waits in the folded "Archived" section, where I can bring it back. A message with Undo follows at once, with no confirm dialog.

Spec: `../spec.md` (Screen, Database functions: Archive, Bring back).

**Blocked by:** 03 (Add and edit a category)

**Status:** ready-for-agent

- [ ] Archive in the pane and in the palette archives the category and its active children
- [ ] Undo brings back exactly the categories that archive changed, so a child archived earlier stays archived
- [ ] An archived category shows only its name and "Bring back", and cannot be changed in the database code either
- [ ] Bringing back a group brings back all its children
- [ ] A child whose parent is archived cannot be brought back alone; the message names the parent
- [ ] Bring back is in the palette for an archived category; the palette never offers what cannot happen
- [ ] Tests on real SQLite cover archiving a group with one child already archived, its undo, bringing back, and the refused child
- [ ] The category pane has a story for an archived category
