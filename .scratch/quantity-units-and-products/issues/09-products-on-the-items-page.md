# 09: Products on the Items page

**What to build:** On the Items page an item shows the number of its products in the list, and its pane holds a table "Products of <item>", as in variant B of the prototype. Each row has the product's name, its usual unit and size, the number of its transactions, and Move, Merge and Delete. The name and the usual unit and size are fixed in the row and saved when the cell is left. Every action offers Undo.

Moving a product to another item moves every transaction of it. Changing its usual unit and size changes no transaction. Merging two items moves the merged item's products to the kept one, and an item that has products cannot be deleted.

Spec: `../spec.md` (Database functions: Products, Items; The Items page; user stories 80 to 91). Look: the Items page of variant B of the prototype.

**Blocked by:** 07

**Status:** ready-for-agent

- [ ] The Items list shows the number of products beside an item that has any; the list has no rows for products
- [ ] The item's pane has the products table under its own fields; with no products its place says they are made with "Create product …" while a line is typed
- [ ] A product's name is fixed in its row and saved when the cell is left; a refused name stays in the cell with the reason
- [ ] The usual unit and size are fixed in the row, written as `pack (3 kg)`, with the rule that a size needs a counted unit; changing them leaves every old transaction unchanged (a done-when line)
- [ ] Move asks for an item with the item suggestions and rewrites the item on every transaction of the product in one write (a done-when line); Undo puts the old item back on exactly those transactions
- [ ] Merge asks for another product, of any item; every transaction of the merged product gets the kept product and the kept product's item; Undo puts them back
- [ ] Delete is disabled with the reason while a transaction uses the product; a delete can be undone
- [ ] Merging two items moves the merged item's products to the kept item, and its Undo moves them back
- [ ] Deleting an item is refused with the reason while a product belongs to it
- [ ] Every product row and its actions can be reached and used by keyboard, and the table works at phone width
- [ ] The products table has stories: filled, empty, and a refused name
