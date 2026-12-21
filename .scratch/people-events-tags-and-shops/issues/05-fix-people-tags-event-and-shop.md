# 05: Fix people, tags, event and shop in the grid and the details pane

**What to build:** I can fix the new fields of any line by keyboard, as I fix the others. In the batch grid and the details pane, the People, Tags and Event cells are written as in the quick line: I edit `@wife @son` to `@wife`, add `#work`, or clear a cell to remove them, with the same suggestions and "Create …" for the piece I am typing. The More cell reads `shop:Ak_gaya` beside `?` and `date:`. A cell takes only its own marker; anything else stays in the cell, marked with its reason, and is not kept.

Spec: `../spec.md` (Cells and the details pane; Database functions: Transactions, Change).

**Blocked by:** 03 (Tags from the quick line), 04 (Events and shops from the quick line)

**Status:** ready-for-agent

- [ ] The People, Tags and Event cells are read with the reader's own piece reading; another marker in a cell is unreadable ("Only @ people go here."); an unknown name says "Pick one, or choose Create …"; a repeat is kept once
- [ ] An empty People, Tags or Event cell clears the field
- [ ] The More cell reads `?`, `date:` and `shop:Name`, and clearing `shop:` clears the shop
- [ ] Suggestions and "Create …" work for the piece being typed at the end of a cell, in the grid and in the details pane
- [ ] Changing a transaction takes people and tags as the whole new set, deletes only the links that left, inserts only the ones that came, and keeps the rows of links that stayed; the event and shop can be set or cleared
- [ ] Tests on real SQLite cover a changed set keeping the rows that stayed and clearing event and shop; pure tests cover reading each cell, including another marker in it
