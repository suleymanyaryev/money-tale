# 08: Fix a row's item or product

**What to build:** The item cell of the grid and the Item row of the details are the same one field as the bare text: they find items and products together, with the grouped popover and both "Create …" rows. Picking a product sets the row's product and item. Picking an item removes a product that does not belong to it. In a row that is not saved yet, a pick also fills the unit and size where the row has none.

Spec: `../spec.md` (What a transaction may hold; The grid: Item cell, Filling in a row; The list and the details; user stories 52 to 54, 77).

**Blocked by:** 04, 07

**Status:** resolved

- [x] The item cell and the details' Item row suggest products and items in the grouped popover, with "Create item …" and "Create product … of [item]"
- [x] Picking a product sets the product and its item
- [x] Picking an item sets the item and clears a product of another item; a product of that item stays
- [x] Emptying the cell clears the item and the product
- [x] The database keeps the same rule: a change of the item to one the product does not belong to clears the product
- [x] A pick fills the category as it does today
- [x] In a row that is not saved yet, a pick fills the unit and size where the row has none: the item's last unit, or the product's usual unit and size
- [x] In a saved row with a quantity and no unit, a pick fills the unit and size; a row that has a unit keeps it
- [x] Repeat the last row copies the product with the item
- [x] The amount is never changed by a pick

## Comments

Choices where the spec is silent:

- A pick fills the category only where the row has none, on a saved row too. A category the row has is never replaced. An archived category is not filled.
- Filling the category of a saved row leaves its "to finish" mark, as setting the category by hand does. An income category turns the sign of the amount, as it does by hand; the number stays.
- A product with no usual unit fills no unit, not the unit of its item, as in the quick line.
- Picking the item of the product the row has keeps the product. Emptying the cell is how to drop it.
- The details show the item in the Item row, as the product has its own row, but editing the Item row starts from the product's name, which is what the field holds.
- "Create product …" in a cell puts the new product on the row at once and moves on as Enter does. Leaving its item field by the prefix creates nothing, and the text stays in the cell, refused.
- A filled category or unit takes the place of a text its cell had refused.
- The reason for an unknown name is the quick line's: "No item or product “x”. Pick one, or choose Create …".
