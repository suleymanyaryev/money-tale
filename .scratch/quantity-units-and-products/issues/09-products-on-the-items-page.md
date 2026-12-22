# 09: Products on the Items page

**What to build:** On the Items page an item shows the number of its products in the list, and its pane holds a table "Products of <item>", as in variant B of the prototype. Each row has the product's name, its usual unit and size, the number of its transactions, and Move, Merge and Delete. The name and the usual unit and size are fixed in the row and saved when the cell is left. Every action offers Undo.

Moving a product to another item moves every transaction of it. Changing its usual unit and size changes no transaction. Merging two items moves the merged item's products to the kept one, and an item that has products cannot be deleted.

Spec: `../spec.md` (Database functions: Products, Items; The Items page; user stories 80 to 91). Look: the Items page of variant B of the prototype.

**Blocked by:** 07

**Status:** resolved

- [x] The Items list shows the number of products beside an item that has any; the list has no rows for products
- [x] The item's pane has the products table under its own fields; with no products its place says they are made with "Create product …" while a line is typed
- [x] A product's name is fixed in its row and saved when the cell is left; a refused name stays in the cell with the reason
- [x] The usual unit and size are fixed in the row, written as `pack (3 kg)`, with the rule that a size needs a counted unit; changing them leaves every old transaction unchanged (a done-when line)
- [x] Move asks for an item with the item suggestions and rewrites the item on every transaction of the product in one write (a done-when line); Undo puts the old item back on exactly those transactions
- [x] Merge asks for another product, of any item; every transaction of the merged product gets the kept product and the kept product's item; Undo puts them back
- [x] Delete is disabled with the reason while a transaction uses the product; a delete can be undone
- [x] Merging two items moves the merged item's products to the kept item, and its Undo moves them back
- [x] Deleting an item is refused with the reason while a product belongs to it
- [x] Every product row and its actions can be reached and used by keyboard, and the table works at phone width
- [x] The products table has stories: filled, empty, and a refused name

## Comments

- Move, Merge and Delete show the Undo message, as the spec says. A changed name or usual unit and size shows none, as with a saved item.
- Enter in a cell saves it and stays there. Esc brings the stored value back.
- Move and Merge open a text field under the row, and act at once when a name is taken. They offer nothing to create.
- An unknown unit in the row is refused; units are made while a line is typed.
- A product of the merged item takes all its transactions with it. The Undo of a move gives the old item to every transaction the product has then, so that a product and its transactions never disagree.
- The reason a used product cannot be deleted stands once, under the table.
- Deleting an item with products is refused in the message, as with an item that has transactions.
- The spec's query for the latest transactions of one product was not made: a product has no pane that would show them.
- The suggestion popover moved to `shared/suggestions`, as the Items page now uses it too.
