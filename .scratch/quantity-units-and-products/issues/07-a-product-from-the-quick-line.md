# 07: A product from the quick line

**What to build:** The bare text of the quick line now finds **Products** as well as **Items**. The popover groups them under "Products" (name, item, usual unit and size) and "Items", with a "Create" group at the foot. "Create product “ariel 4kg” of [item]" makes a product: taking the row puts the keyboard in its item field, with item suggestions and "Create item …", and Enter creates it.

Picking a product fills its item, the category last used with it (else with its item), and, when a quantity is typed with no unit, its usual unit and size. It never fills the amount. A product with no usual unit takes the unit and size of the first line that gives it one.

The product shows in "Reads as", in the grid's item cell (read only here; ticket 08 makes the cell find products), in the details and in the day card.

Spec: `../spec.md` (Tables; What a transaction may hold; Database functions: Products (add, queries), Items (names), Transactions; The quick-line reader: Item or product, Filling, Sources; Creating from the suggestions; The suggestion popover; user stories 32 to 44, 75c, 75d). Look: the suggestions of variant B of the prototype.

**Blocked by:** 01, 02

**Status:** resolved

- [x] The `products` table and the `product_id` column of `transactions` exist as the milestone lists them, with indexes on `transactions.product_id` and `products.item_id`, and are in the released list of the schema test
- [x] The bare text matches product names first and item names second, whole and without regard to capitals; a product gives the product and its item
- [x] A draft with a product is stored with that product's item, whatever item the draft names
- [x] The popover for the bare text has the groups Products, Items and Create, each only when it has rows; a product row shows its item and its usual unit and size
- [x] "Create item …" works as today; "Create product … of [item]" puts the keyboard in an empty item field with item suggestions and "Create item …"; Enter creates the product under that item and puts its name in the line; Esc goes back with nothing created
- [x] A product name is trimmed, may have several words, and is refused when a product or an item has it, without regard to capitals; an item name that a product has is refused the same way
- [x] Picking a product fills the item, the category last used with the product or else with its item, and with a typed quantity and no unit its usual unit and size; typed values win; the amount is never filled (a done-when line)
- [x] "Reads as" shows the product and where the item, category, unit and size come from
- [x] A line saved with a product that has no usual unit, and with a typed unit, gives the product that unit and size in the same write; a product that has a usual unit keeps it
- [x] The units tab's use counts include a product's usual unit and usual size unit, and its merge moves them
- [x] The grid's item cell shows the product's name with the item's name small after it; the details show a Product row; the day card row shows the product's name in the item's place
- [x] The write-back of a saved transaction gives the product's name and reads again to the same fields
- [x] Fixing another cell of a saved row, deleting it and restoring it keep its product
- [x] The example receipt lines of the feature scope that name a product read as written
- [x] The popover has stories for the three groups and for the item field of "Create product …"

## Comments

- The Create rows are "Create item “x”" and "Create product “x” of …". Everywhere an item is made from a cell the label is now "Create item “x”" too.
- Tab with nothing highlighted takes the first Create row, so it makes an item, as before. A product takes the arrows or a click.
- The best match is highlighted across the groups: an item with the whole name typed wins over a product that only contains it.
- Enter on an item in the item field creates the product at once. Leaving the field with the mouse ends the step with nothing created.
- A product with no usual unit does not take the unit last used with its item.
- When the category last used with the product is archived, the one last used with its item is filled.
- A size typed on a later line is not added to a usual unit the product already has.
- Changing a transaction's item to another one clears its product. Ticket 08 builds on it.
- An unknown name in the bare text reads "No item or product “x”", because it is matched against both.
- The details have a Product row only when the transaction has a product. The Item row keeps the item's name.
- A unit that only products use has its own reasons: "Cannot be deleted while a product uses it." in the pane and "is used by a product" from the database.
