# 09: The Items page

**What to build:** A new Items section, on the key `i` between Categories and Settings, lets me tidy the list of items that grows as I type. It is made like the Categories page: the list on the left, the chosen item's form in the pane. I can rename an item, put it under one parent item, merge it into another so every transaction moves, and delete an unused one. A merge and a delete can be undone right after.

Spec: `../spec.md` (Database functions: Items; Where the code lives; Keyboard). Rules: "Items, products and quantity" in `docs/planning/feature-scope.md`.

**Blocked by:** 03 (Items and suggestions)

**Status:** ready-for-agent

- [ ] The Items section is in the sidebar, the phone tabs and the palette, on `i`; while a grid cell is selected the grid keeps `i`
- [ ] The list shows parents followed by their children, sorted by name without regard to case; Up and Down choose
- [ ] The pane edits the name and the parent (none, or a top-level item); an item with children cannot get a parent, and an item cannot be its own parent
- [ ] Names are trimmed, not empty, and used once in any letter case
- [ ] Merge moves every transaction to the kept item; an item with children cannot be merged into another; undo puts the item back and moves exactly those transactions back, refused when the name is used again or the parent is gone
- [ ] Delete refuses an item a transaction uses or one with children; undo puts it back
- [ ] Tests on real SQLite cover names, parent rules, merge with undo and delete; a page test covers rename, merge, delete and the undo messages; stories cover the item pane
