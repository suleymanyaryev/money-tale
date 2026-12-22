# 08: Fix a row's item or product

**What to build:** The item cell of the grid and the Item row of the details are the same one field as the bare text: they find items and products together, with the grouped popover and both "Create …" rows. Picking a product sets the row's product and item. Picking an item removes a product that does not belong to it. In a row that is not saved yet, a pick also fills the unit and size where the row has none.

Spec: `../spec.md` (What a transaction may hold; The grid: Item cell, Filling in a row; The list and the details; user stories 52 to 54, 77).

**Blocked by:** 04, 07

**Status:** ready-for-agent

- [ ] The item cell and the details' Item row suggest products and items in the grouped popover, with "Create item …" and "Create product … of [item]"
- [ ] Picking a product sets the product and its item
- [ ] Picking an item sets the item and clears a product of another item; a product of that item stays
- [ ] Emptying the cell clears the item and the product
- [ ] The database keeps the same rule: a change of the item to one the product does not belong to clears the product
- [ ] A pick fills the category as it does today
- [ ] In a row that is not saved yet, a pick fills the unit and size where the row has none: the item's last unit, or the product's usual unit and size
- [ ] In a saved row with a quantity and no unit, a pick fills the unit and size; a row that has a unit keeps it
- [ ] Repeat the last row copies the product with the item
- [ ] The amount is never changed by a pick
