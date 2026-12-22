# Quantity, units and products

Status: ready-for-agent

Milestone: `docs/milestones/07-quantity-units-and-products.md`. Product rules: the sections "Items, products and quantity", "The entering place" and "Quick line" (with "Quantity and amount") of `docs/planning/feature-scope.md`. Tables: `docs/planning/data-model.md`, "Items, products and units". Words in **bold** are defined in `GLOSSARY.md`. Builds on `.scratch/entering-single-lines/spec.md`, `.scratch/people-events-tags-and-shops/spec.md` and `.scratch/receipts/spec.md`.

## Problem Statement

The app knows that I bought potato for 11.64, and nothing more. It does not know that it was 1.21 kg, so I cannot tell later whether 9.62 per kilogram was a good price. It does not know which washing powder I bought, so Persil 3kg and a cheap powder are the same "washing powder". At the bazaar I know the weight and the price per kilogram and have to multiply them myself before I type. And when I type an item I bought last week, the app tells me nothing about what I paid for it then.

## Solution

A line can say how much was bought: a quantity, a **Unit** and, for a counted unit, the **Size** of one unit. I type it in the quick line after `x` (`x1.21 kg`, `x2 pack (40 item)`) or in the new Qty, Unit and Size cells of the grid. Beside them the grid shows the price per unit and the last price I paid, so a receipt reads as a price sheet. With `*` I type the price per unit and the app works out the amount: `potato x1.21 kg *9.62` stores 11.64.

The item field now also finds **Products**. A product is an exact thing under one **Item**, such as Persil 3kg under Washing powder, and it remembers its usual unit and size. Picking a product fills its item, the category, the unit and the size. Picking an item fills the category and the unit I used with it last time. Neither fills the amount.

While I type a line with an item or product, the app shows the last price per unit as a hint: at this shop if I bought it here before, otherwise anywhere, with the shop and the date. It compares only what can be compared: 500 g with 1 kg, never a pack with a kilogram. For a counted unit it proposes the amount, which I take or type over. The hint is written inside the quick line, and the suggestions open in a popover above it, so nothing on the page moves while I type.

On the Items page each item's pane lists its products, where I rename, merge, delete and move them. On the Lists page a new Units tab lets me rename, merge and delete my counted units. The six measures (`kg`, `g`, `l`, `ml`, `m`, `m2`) are built in and fixed.

## User Stories

Quantity in the quick line

1. As the user, I want `x2` on a line to record a quantity of 2, so that I can say how many I bought.
2. As the user, I want `x1.21 kg` to record a quantity with a unit, so that weighed goods are stored as weighed.
3. As the user, I want `x1.21kg`, with no space, read the same, so that I can type as I write.
4. As the user, I want `x2 pack (40 item)` to record quantity 2, unit pack and size 40 item, so that two packs of forty are not eighty packs.
5. As the user, I want `x1 bottle (20 l)` to record a size in a measure, so that a big bottle can be compared with a small one.
6. As the user, I want `,` and `.` both read as the decimal mark in a quantity and a size, so that it works like the amount.
7. As the user, I want up to three decimals in a quantity and a size, and a fourth marked as unreadable, so that nothing is rounded behind my back.
8. As the user, I want a number with no `x` never read as a quantity, so that `potato 2` is still an amount of 2.
9. As the user, I want a quantity of zero or a second quantity on the same line marked as unreadable, so that typos are caught.
10. As the user, I want a size without a unit, or a size on a measure (`x2 kg (40 item)`), marked as unreadable with the reason, so that a size always says what is inside one counted unit.
11. As the user, I want a size with a number and no unit of its own (`(40)`) marked as unreadable, so that every stored size can be compared.
12. As the user, I want a quantity with no unit to take the unit I last used with the item, or the product's usual unit and size, so that `potato x1.21` is enough.
13. As the user, I want a quantity on a line with no item (`/taxi x3 60`), so that I can record three rides.
14. As the user, I want the quantity anywhere on the line, before or after the amount, so that the order of typing is free as for the other pieces.
15. As the user, I want "Reads as" to show the quantity, the unit and the size, and which of them were filled from the item or product, so that I see what will be stored.
16. As the user, I want a line with a quantity and no amount to stay unsaved with the reason, so that the rule "no amount, no save" still holds.

Units in the quick line

17. As the user, I want suggestions for units while I type the word after a quantity, with the measures and my counted units together, so that I do not make `pak` beside `pack`.
18. As the user, I want "Create unit …" in those suggestions for a word that is no unit yet, so that my list of counted units grows as I type.
19. As the user, I want a word after a quantity that is no unit and was not created marked as unreadable, so that nothing is guessed.
20. As the user, I want the same suggestions and "Create unit …" for the unit inside the brackets of a size, so that `(40 item)` works the first time.
21. As the user, I want unit names matched without regard to capitals, so that `KG` is `kg`.
22. As the user, I want a unit name to be one word, so that the reader always knows where it ends.

Price per unit

23. As the user, I want `*9.62` to mean a price per unit that is multiplied by the quantity, so that I type what the seller says.
24. As the user, I want `potato x1.21 kg *9.62` to store 11.64, so that the amount is the one I paid.
25. As the user, I want the result rounded to whole minor units with a half going away from zero, so that it matches the till.
26. As the user, I want `*` without a quantity marked as unreadable with the reason, so that I never store a unit price as the amount.
27. As the user, I want "Reads as" to show the amount worked out, so that I can check it against the scale before Enter.
28. As the user, I want `*9.62` with `x2 pack (40 item)` to be the price of one pack, not of one piece, so that `*` always goes with the quantity I typed.
29. As the user, I want `-10%` and `was:` to work with `*` as they do with a plain amount, so that a discounted weighed good is one line.
30. As the user, I want only the amount stored, never the price per unit, so that the paid amount is the one fact.
31. As the user, I want the price per unit shown wherever the quantity is shown, worked out from the amount, so that I see it without typing it.

Items and products in one field

32. As the user, I want the bare text to search items and products together, so that I pick an exact thing or a kind of thing in the same place.
33. As the user, I want a product in the suggestions shown with its item (`Persil 3kg · Washing powder`), so that I can tell a product from an item.
34. As the user, I want picking a product to fill its item, so that a transaction with a product always has that product's item.
35. As the user, I want picking a product to fill the category last used with it, or with its item when the product is new, so that I do not type the category.
36. As the user, I want picking a product to fill its usual unit and size when I type a quantity, so that `persil 3kg x1` is enough.
37. As the user, I want picking an item to fill the category and the unit last used with it, as the category is filled today, so that the common case costs nothing.
38. As the user, I want what was filled never to win over what I typed on the line, so that an exception is one more word.
39. As the user, I want neither an item nor a product ever to fill the amount, so that an old price is never saved by mistake.
40. As the user, I want "Create product …" beside "Create item …" for a name that matches nothing, so that I can make either where I type.
41. As the user, I want "Create product …" to ask which item it belongs to, with the item suggestions and "Create item …", so that every product has an item from the start.
42. As the user, I want a product I create from a line with a unit and a size to take them as its usual unit and size, so that I set them once without visiting another page.
43. As the user, I want a product name that another product or an item already has refused with the reason, so that one name in the field means one thing.
44. As the user, I want bazaar goods to have an item and no product, so that potato needs no brand.

The grid

45. As the user, I want the quantity as three cells, Qty, Unit and Size, between the item and the amount, so that each part stands in its own column and I can read down a column.
46. As the user, I want the Qty cell to also take the whole text as in the quick line (`2 pack (40 item)`) and fill all three cells, so that I learn one way of writing.
47. As the user, I want unit suggestions and "Create unit …" in the Unit cell and in the Size cell, so that the cells are as helpful as the quick line.
48. As the user, I want a quantity, unit or size the app cannot read to stay in its cell, marked with the reason, and not be kept, as for every other cell.
49. As the user, I want clearing the Qty cell to remove the quantity, unit and size together, and clearing the Unit cell to remove the size too, so that a wrong quantity is easy to drop.
50. As the user, I want a "Per unit" cell that shows the amount divided by the quantity, and that I can type a price into to store the amount worked out, so that I can read and fix the price per unit in the grid.
51. As the user, I want a later change of the quantity to leave the amount as it is, so that the app never changes what I paid.
52. As the user, I want the item cell to show the product when the row has one, and to find items and products together, so that the cell is the same one field as in the quick line.
53. As the user, I want picking a product in the item cell to set the row's item, and picking an item to remove a product that does not belong to it, so that the two never disagree.
54. As the user, I want picking an item or product in an empty row to fill the category, unit and size where they are still empty, so that filling a row field by field is as fast as the quick line.
55. As the user, I want "Repeat the last row" to copy the item, product, unit and size, leave the quantity, amount and note empty, and put the cursor in the quantity, so that five weighed bags take five weights and five amounts.
56. As the user, I want a "Last" cell on every row with the last price per the row's unit before this line and how much today's price is above or below it (▲ 5 %, ▼ 10 %), so that the grid is a price sheet of the receipt.
56a. As the user, I want the shop and date of a row's last price shown under the grid while a cell of that row is selected, and on hover, so that I know what "Last" compares with by keyboard too.
56b. As the user, I want "Per unit" and "Last" left empty on a row with no quantity, and "Last" empty when nothing compares, so that the sheet shows only what it knows.
56c. As the user, I want the arrows and Tab to pass over the "Last" cell, as it can never be edited, so that it costs no key press.
56d. As the user, I want the grid made compact, and never scrolling sideways on a desktop, so that I see every row whole without reaching for the mouse.
56e. As the user, I want the Event and Note columns to fold into the More cell when the pane is too narrow for all the columns, still shown and still fixed there, so that a narrow window loses no field.

The last price hint

57. As the user, I want a hint with the last price per unit as soon as the line has an item or product, so that I know whether today's price is good while I stand at the till.
58. As the user, I want the hint to use the last purchase at the line's shop when there is one, so that I compare the shop with itself.
59. As the user, I want the hint to fall back to the last purchase anywhere, saying the shop and the date, so that I still have a number.
60. As the user, I want the hint to say the date also for the same shop, so that I know how old the price is.
61. As the user, I want the hint for a product to come from that product's purchases, and the hint for an item with no product from purchases of that item with no product, so that Persil is never compared with a cheap powder.
62. As the user, I want 500 g compared with 1 kg and 330 ml with 1 l, so that the hint works across the sizes I buy.
63. As the user, I want a pack with a size compared by what is inside (2 packs of 40 for 300 is 3.75 per item), so that different pack sizes compare.
64. As the user, I want a pack with no size compared only with the same unit with no size, and never with a kilogram, so that the hint is never nonsense.
65. As the user, I want the hint shown in the unit of my line when I typed one, and otherwise in the unit of the last purchase, so that I do not convert in my head.
66. As the user, I want no hint when there is no earlier purchase with a quantity in a comparable unit, so that the app says nothing rather than something wrong.
67. As the user, I want purchases in another currency left out of the hint, so that manat are never compared with dollars.
68. As the user, I want the hint to use the amount really paid, so that a discounted price counts as the price I got.
69. As the user, I want money-in lines of an item left out of the hint, so that selling something does not look like a price.
70. As the user, I want the line I am fixing left out of its own hint, so that the hint is about earlier purchases.
71. As the user, I want the hint written inside the quick line, after my text and in a muted colour, so that it is where my eyes are and moves nothing on the page.
72. As the user, I want, for a counted unit and a typed quantity and no amount yet, the proposed amount (quantity times last price) shown as a small "Tab" chip inside the quick line, and as the first suggestion in an empty amount cell, so that a known price is one key.
73. As the user, I want to type my own amount over the proposal, so that the hint never decides.
74. As the user, I want no amount proposed for a measure, so that weighed goods always get the amount from the scale.
75. As the user, I want Enter on a line with no amount never to save the proposal by itself, so that nothing is stored that I did not take.

Suggestions that move nothing

75a. As the user, I want the suggestions of the quick line shown in a popover above it, for every list (items and products, categories, wallets, people, tags, events, shops and units), so that the page never jumps up or down while I type.
75b. As the user, I want the popover to open and close without moving the quick line, "Reads as" or the grid by one pixel, so that my eyes stay on the text.
75c. As the user, I want the suggestions of products and items in one popover, grouped under "Products" and "Items", a product with its item and its usual unit and size, so that I can tell them apart at a glance.
75d. As the user, I want "Create item …" and "Create product … of [item]" in a "Create" group at the foot of that popover, so that making a new one is in the same place.
75e. As the user, I want the same keys as today in the popover (Up and Down choose, Tab or Enter takes, Esc closes it and keeps my text), so that only the place changes.
75f. As the user, I want the header fields of the slip to use the same popover, so that suggestions look and behave the same everywhere on the page.

Seeing what is stored

76. As the user, I want the details of a transaction to show the product, the quantity with unit and size, and the price per unit, so that I see everything I recorded.
77. As the user, I want to fix the quantity and the item or product from the details as from a cell, so that a mistake found later is one edit.
78. As the user, I want a transaction's row in its day card to show the quantity and unit beside the item, and the product's name when it has one, so that I recognise a purchase.
79. As the user, I want "write it as a quick line" for a saved transaction to give the quantity, unit and size after `x` and the paid amount, so that the text reads back to the same fields.

Tidying products

80. As the user, I want the Items list to stay a list of items, each with the number of its products, so that the list does not grow a third level.
81. As the user, I want the chosen item's pane to hold a table of its products, each row with the name, the usual unit and size, the number of transactions, and Move, Merge and Delete, so that I tidy the products where their item is.
82. As the user, I want to rename a product, so that a spelling mistake is fixed everywhere.
83. As the user, I want to change a product's usual unit and size and have every old transaction keep its own, so that history stays as it was bought.
84. As the user, I want to move a product to another item and have every transaction of it take the new item, so that the product and its purchases stay together.
85. As the user, I want to merge a product into another and have all its transactions move to the kept one with the kept one's item, so that two spellings become one.
86. As the user, I want to delete a product only when no transaction uses it, with the reason when it is refused, so that no transaction loses its product.
87. As the user, I want delete, merge and move to offer Undo right after, so that they are safe to try.
88. As the user, I want merging two items to move the merged item's products to the kept item, and the undo to put them back, so that no product is left under an item that is gone.
89. As the user, I want an item that has products not to be deleted, with the reason, so that every product keeps an item.
90. As the user, I want to rename a product and change its usual unit and size in its row of that table, saved when I leave the cell, so that a fix is one edit.
91. As the user, I want to reach every product row and its actions by keyboard, so that products need no mouse.

Tidying units

92. As the user, I want a Units tab on the Lists page with the measures and my counted units, so that I see every unit in one place.
93. As the user, I want to rename a counted unit, so that `pak` becomes `pack` on every transaction and product.
94. As the user, I want to merge a counted unit into another and have every quantity, size and product that used it move to the kept one, so that two spellings become one.
95. As the user, I want to delete a counted unit only when no transaction and no product uses it, so that no quantity loses its unit.
96. As the user, I want merge and delete to offer Undo, as on the other tabs.
97. As the user, I want the six measures marked as built in, with no rename, merge or delete offered, so that conversion between them always works.
98. As the user, I want a counted unit never merged into a measure or a measure into anything, so that a pack never silently becomes a kilogram.
99. As the user, I want a unit name that already exists refused, without regard to capitals, so that the list stays clean.
100. As the user, I want each unit to show how often it is used, so that I can tell the typo from the real one.

Everywhere

101. As the user, I want the six measures to be there in a new database and in the one I already have after the update, so that `kg` works at once.
102. As the user, I want transactions from before this milestone to open unchanged, with no quantity and no product, so that the update costs me nothing.
103. As the user, I want all of this to work offline, by keyboard, in light and in dark, so that it is like the rest of the app.
104. As the user, I want a receipt line to take a quantity, a product and a price per unit exactly as a single line does, so that the example receipt in the feature scope can be typed as written (except `!refund`).

## Implementation Decisions

### Tables

- Two new local-only tables, exactly as the milestone lists them: `units` (`name`, `created_at`, `updated_at`) and `products` (`name`, `item_id`, `unit_id`, `size_quantity`, `size_unit_id`, `created_at`, `updated_at`).
- `transactions` gets `product_id`, `quantity`, `unit_id`, `size_quantity` and `size_unit_id`, all optional.
- `quantity` and `size_quantity` are integers in whole thousandths: 1.21 kg is `1210`.
- Indexes: `transactions.product_id` and `products.item_id`.
- One new migration inserts the six measures with fixed ids equal to their names: `kg`, `g`, `l`, `ml`, `m`, `m2`. It runs on a new database and on an existing one. No stored transaction changes.
- No counted unit is seeded. `pack`, `bottle` and the others in the feature scope are examples; the user makes each with "Create unit …".
- The new tables and columns are added to the released list in the schema test when this ships.

### Measures and quantities (shared, pure)

A small shared module, used by the database layer and by the transactions, items and lists features. It knows no feature.

- The six measure ids, and for each its kind and its factor to the base of the kind: mass (`kg` 1, `g` 0.001), volume (`l` 1, `ml` 0.001), length (`m`), area (`m2`). A unit whose id is not one of the six is a counted unit.
- Reading a quantity text into thousandths without multiplying a decimal number, as money is read: `.` or `,`, at most three decimals, more than zero.
- Writing thousandths back as text with no trailing zeros.
- The price per unit: the amount in minor units divided by the quantity, for display only.
- The amount from a price per unit: quantity in thousandths times price in minor units, divided by 1000, rounded half away from zero, in integers.

### What a transaction may hold (kept by the database layer)

Checked inside the write transaction, with the existing integrity error:

- A quantity is more than zero.
- A unit needs a quantity. A size needs a unit that is a counted unit. A size has both its number and its unit, and the number is more than zero.
- Every unit id and product id exists.
- A product sets the item: a draft with a product is stored with that product's item, whatever item the draft names. A change of the item to one the product does not belong to clears the product.
- The quantity never changes the amount, and the amount never changes the quantity.

### Database functions

One new module each for the units and the products entities, and changes to the transactions and items modules. Units and products follow the items module and the named lists; no new generic layer.

**Units.**

- Queries: all units by name, and the number of uses of each. A use is a transaction's unit, a transaction's size unit, a product's usual unit or a product's usual size unit.
- Add (the "Create unit …" path), rename, merge, delete, and the restores that undo a merge and a delete.
- A name is one word, trimmed, and unique without regard to capitals.
- Rename, merge and delete are refused for a measure. A merge into a measure is refused too.
- A merge rewrites all four uses to the kept unit and removes the merged one. Its result holds what the restore needs to put every use back.
- A delete is refused while any use exists.

**Products.**

- Queries: all products with their item, usual unit and size; the number of transactions of each; the latest transactions of one.
- Add takes a name, an item and an optional usual unit and size.
- Save changes the name, the item, the usual unit and the usual size. A changed item rewrites `item_id` on every transaction of the product in the same write. A changed usual unit or size touches no transaction.
- Merge moves every transaction of the merged product to the kept one, gives those transactions the kept product's item, and removes the merged product. Delete is refused while a transaction uses the product. Both have a restore; undoing a move or merge puts the old item back on exactly the transactions that were changed.
- A product name is trimmed, may have several words, and is unique without regard to capitals among products and among items. The items module refuses, in the same way, an item name that a product has.
- The usual size follows the same rule as a transaction's: only with a counted usual unit, and with both number and unit.

**Items.**

- Merging two items moves the merged item's products to the kept item; its restore moves them back.
- Deleting an item is refused while a product belongs to it.

**Transactions.**

- The draft, the change and every row query carry the product, quantity, unit, size number and size unit.
- "Last used" grows from category to category and unit: for each item, the category and the unit of its newest transaction that has one; for each product, the category of its newest transaction that has one. Nothing is stored for this.
- A new query for the hint: the earlier purchases of one item and one product (or of the item with no product), money out only, that have a quantity, newest first, each with its amount, currency, quantity, unit, size, shop and date. Choosing among them is a pure function, below.
- Delete and restore of a transaction keep the new columns.

### The quick-line reader

The reader stays one pure function. Its input gains the products (each with its item, usual unit and size), the units, the unit last used per item and the category last used per product. Its output gains pieces and fields; the old ones do not change.

- **Quantity piece.** `x` straight before a number starts it. The unit is the next word when that word is a unit name, also when it is glued to the number. A size is the bracket that follows the unit: a number and a unit name. The piece covers all of it, so one unreadable part marks the whole piece with one reason.
- A word after the quantity that is no unit: while it is the last word being typed, it is the name the unit suggestions are for; otherwise it is read as before (bare text for the item, or unreadable).
- **Price-per-unit amount.** `*` straight before an amount. It needs a quantity on the line, in any position. The amount piece then carries the amount worked out; a sum after `*` is allowed and is summed first. `-10%` and `was:` then act on the amount worked out.
- **Item or product.** The bare text is matched against product names first and item names second, whole and without regard to capitals. A product gives the product and its item. Names cannot collide (see Products), so the order only matters for old data that has none.
- **Filling.** With an item: the category last used with it (as today) and, when a quantity is typed with no unit, the unit last used with it. With a product: the category last used with the product, else with its item; and, when a quantity is typed with no unit, its usual unit and size. A unit that is filled is never given a size from elsewhere. Without a typed quantity no unit or size is stored.
- **Sources.** The fields say where the unit and size come from: typed, the item, or the product. "Reads as" shows them as it shows the category from an item.
- **The name being typed** gains two lists: `unit` (after a quantity and inside a size bracket) and the product names inside the existing item list. Suggestions for the bare text show products with their item. "Create …" for the bare text offers both an item and a product.
- **The draft** gains the product, quantity, unit and size. A quantity with no amount gives no draft, with the reason.
- **Writing back** a saved transaction as a quick line gives the product's name when it has one, else the item's; `x`, the quantity, the unit and the size; and the paid amount, never `*`. Read again it gives the same fields.

### Creating from the suggestions

- "Create unit …" adds the unit and takes it into the text, as the other lists do.
- "Create product …" needs an item, and picks it in the same row of the popover: `Product “ariel 4kg” of [item]`. Taking the row puts the keyboard in its item field, a text field with the item suggestions and "Create item …". Enter there creates the product under that item and puts the product's name in the line. Esc goes back to the line with nothing created. The item field starts empty. This is interface state of the quick line or cell, not stored.
- When a line or a row is saved with a product that has no usual unit yet, and the line has a typed unit, the product takes the line's unit and size as its usual ones in the same write. A product that already has a usual unit is only changed on the Items page.

### The suggestion popover

- The suggestions of the quick line move out of the page's flow into a popover anchored above the quick line, for every list. Opening or closing it changes no other element's place or size.
- It is one component for the quick line, the grid's cells and the slip's fields. A cell's suggestions are already drawn outside the flow; they take the same look.
- For the bare text it shows three groups, each only when it has rows: Products (name, item, usual unit and size), Items (name, unit last used) and Create. The other lists show one plain list with their "Create …" row last.
- The keys and which row is highlighted first are as today. The popover never takes the focus from the text, except for the item field of "Create product …".
- It is as wide as the quick line, grows upwards, and scrolls inside when it has more rows than fit.

### The grid

This is variant B of the prototype, "Price sheet".

- The grid's fields become: item, qty, unit, size, per unit, last, amount, category, wallet, people, tags, event, note, More. The order of the old ones stays. Qty, unit, size, per unit and last stand together between two hairlines.
- **Qty cell.** A number. It also reads the whole text of the quick line's quantity piece, with or without `x`, and then fills unit and size too. Empty clears quantity, unit and size together.
- **Unit cell.** One unit name, with the unit suggestions and "Create unit …". It needs a quantity on the row. Empty clears the unit and the size. A change to a measure clears the size.
- **Size cell.** A number and a unit (`40 item`, `3 kg`), with the unit suggestions for its second word. It needs a counted unit on the row.
- **Per unit cell.** Shows the amount divided by the quantity, and nothing on a row with no quantity. Typing a price stores the amount worked out, as `*` does in the quick line. `*` is not typed in the amount cell.
- **Last cell.** Read-only, and passed over by the arrows and Tab. It shows the hint's price for the row (below), per the row's own unit, and the change of the row's price per unit against it: ▲ and the percent in the danger colour when today is dearer, ▼ and the percent in the good colour when cheaper, `=` when equal. The shop and date it comes from are its title, and are written under the grid while a cell of the row is selected.
- **Item cell.** Shows the product's name when the row has a product, with the item's name small and muted after it; else the item's name. It finds both. A product sets product and item; an item sets the item and clears a product of another item; empty clears both.
- **Filling in a row.** Picking an item or product fills the category as today. In a row that is not saved yet it also fills the unit and size where the row has none; a unit with no quantity is dropped when the row is saved. In a saved row with a quantity and no unit, it fills the unit and size.
- **Stored** stays as it is today; the price per unit has its own column.
- **Width.** The grid is made compact: tighter cell padding, the number columns (qty, per unit, last, amount) only as wide as their numbers, unit and size as wide as a short word, and long names cut with an ellipsis. On the desktop layout it never scrolls sideways. When the add pane is too narrow for every column, Event and Note leave the grid and fold into the More cell, which then shows and reads them as the quick line writes them (`^Ramadan_2026`, `; the note`) beside what it holds today. They come back as columns when there is room. The fold follows the pane's width, not the window's. Below the desktop layout the grid behaves as it does today.
- **Repeat the last row** copies the item, product, unit and size with everything it copies today, leaves quantity, amount and note empty, and puts the cursor in the Qty cell. This replaces the cursor in the amount from milestone 6.

### The hint

A pure function in the transactions feature's logic. In: the earlier purchases from the query, the line's shop, currency, unit and size, and the id of the row being fixed. Out: nothing, or the price per unit, the unit it is per, the shop and date it comes from, whether that is the line's shop, and for a counted unit with a quantity the proposed amount.

- **The comparable unit** of a purchase: with a size, the kind of the size's unit (its measure kind, or the counted unit itself) and the quantity times the size; without a size, the kind of the unit (its measure kind, or the counted unit itself) and the quantity. A purchase with a quantity and no unit is comparable only with other purchases with no unit.
- Two purchases compare when their comparable units have the same kind: both mass, both volume, both length, both area, or the same counted unit.
- When the line has a unit, only purchases comparable with it count. When it has none yet, the newest purchase decides the unit.
- Among those that count and have the line's currency: the newest at the line's shop when the line has a shop and such a purchase exists, else the newest anywhere. Newest is by date, then by creation time.
- The price is shown per the line's own unit when it has one (a line in `g` against a purchase in `kg` shows the price per kg, the base of the kind; a line in packs of a size shows the price per pack, worked out from the price of what is inside), else per the purchase's unit.
- The proposed amount is the price per the line's unit times the line's quantity, rounded as the price-per-unit amount is. It exists only when the line's unit is a counted unit, a quantity is typed and no amount is typed.
- **In the quick line** the hint is muted text inside the field, at its right end, after what is typed: `last 9.20/kg here, 12 Dec`, or `at Kamil, 2 Dec` for another shop. It takes no space of its own and is cut short when the typed text needs the room. The proposal is a small `Tab 300.00` chip before it; Tab writes the number into the text. It is never saved untaken.
- **In the grid** the hint is the Last cell of each row, worked out for that row from the purchases before it. An empty amount cell being edited offers the proposal as its first suggestion.
- "Reads as" stays the panel it is today and gains rows for the product and the quantity; it does not show the hint.
- The hint is not shown in the details pane or the day cards.

### The Items page

This is variant B of the prototype.

- The list stays a list of items. An item with products shows their number.
- The item's pane gains a table "Products of <item>" under its own fields: one row per product with the name, the usual unit and size (written as `pack (3 kg)`), the number of transactions, and Move, Merge and Delete. Name and usual unit and size are edited in the row and saved when the cell is left; a refused value stays in the cell with the reason.
- Move asks for the item with the item suggestions. Merge asks for another product, of any item, with the product suggestions. Delete is disabled with the reason while a transaction uses the product. All three show the undo message.
- With no products the table's place says that products are made with "Create product …" while a line is typed.
- The item pane refuses delete with the reason while the item has products.
- Products are not created on this page, and a product has no pane of its own.

### The Units tab

- A fifth tab on the Lists page, Units, made like the Tags tab: the list with the number of uses, the pane with the name, Merge and Delete, and the undo messages.
- The six measures are listed first and marked "Built in". Their pane shows the name read-only and offers nothing. They cannot be picked as either side of a merge.
- The tab has its own key in the Lists page's commands, as the other tabs have.

### The list and the details

- The details pane gets Product, Quantity (number, unit and size in one row, written as in the quick line without the `x`) and a read-only Price per unit, shown only when there is a quantity. The Item row finds items and products as the cell does.
- A transaction's row in a day card shows the product's name in the place of the item's when it has one, and the quantity with its unit and size after it.

### Keys and commands

- No new prefix key on the Transactions page. Repeat keeps its key.
- The Items page's commands stay those of the chosen item; the products table is worked with Tab and Enter. The Lists page gets the key for the Units tab.

### Where the code lives

- Database layer: one module for units, one for products; the migration; changes to transactions and items.
- Shared: the measures and quantity module.
- Transactions feature: the reader, the cell values, the grid rows, the hint, the suggestions and their popover, "Reads as", the details and the day cards.
- Items feature: the products table in the item's pane and its actions.
- Lists feature: the Units tab.

## Testing Decisions

A good test checks what the user or the next milestone can rely on: this line reads as this quantity and this amount; after moving this product, these transactions have this item; given these purchases and this line, this hint. It does not check which SQL ran, how components are split, or that a function was called.

The seams are the ones milestones 4 to 6 use. No new seam.

1. **Database functions on real SQLite (main seam).** Prior art: the items, tags, transactions and receipts tests on the in-memory test database, and the migrations and schema tests. Covered:
   - the six measures exist after the migrations run on an empty database and on one at the previous version; rename, merge and delete of a measure refused; a merge into a measure refused
   - a transaction stored and read back with product, quantity, unit and size; each refusal (zero quantity, unit with no quantity, size on a measure, half a size, unknown ids)
   - a product on a draft sets the item; changing the item clears a product of another item
   - products: add, the name unique among products and items, save with a changed usual unit leaving old transactions unchanged, a move rewriting every transaction's item, merge and its undo, a move's undo, delete refused when used, delete and restore
   - a product with no usual unit taking the line's unit and size on first use, and keeping its own afterwards
   - units: add, the one-word and unique-name rules, rename, the merge rewriting all four uses and its undo, delete refused for each kind of use, delete and restore
   - items: a merge moving products and its undo; delete refused while a product belongs to it; an item name that a product has refused
   - the last category and unit per item and the last category per product
   - the hint query: only this item and product, only money out, only rows with a quantity, newest first
2. **Pure functions.** Prior art: the quick-line reader, cell value, grid rows, discount spread and money tests.
   - **The measures and quantity module, test-first:** reading and writing thousandths; the amount from a price per unit, with `1.21 × 9.62 = 11.64`, halves, tiny and large values
   - **The reader, test-first:** every form of the quantity in "Quantity and amount"; glued and spaced units; the size; each refusal; `*` with and without a quantity, before and after it, with a sum, with `-10%` and `was:`; a product and an item as bare text; what each fills and its source; typed values winning over filled ones; the unit name being typed; the two done-when lines `potato x1.21 kg *9.62` and `x2 pack (40 item)`; write-back read again to the same fields; every example receipt line of the feature scope except `!refund`
   - **The hint, test-first:** this shop before anywhere; the shop and date; 500 g against 1 kg; a sized pack against a measure and against another pack size; a pack with no size never against a kilogram; no unit on the line; another currency left out; the row being fixed left out; the proposal only for a counted unit with a quantity and no amount
   - the Qty, Unit, Size and Per unit cells; the Last cell's price and change; the More cell reading and writing an event and a note; the item cell with a product; the repeated row; suggestions with products and units and both "Create …"
3. **The pages, rendered with the database functions replaced.** Prior art: the Transactions page, Items page and Tags page tests, with the commands and the shortcut listener mounted. Covered:
   - Transactions: typing a line with a quantity and seeing "Reads as" and the hint; taking the proposed amount; "Create unit …"; "Create product …" with its item step and Esc; the Qty, Unit, Size and Per unit cells by keyboard, with the Last cell passed over; the popover opening without moving the quick line, for each list; picking a product in the item cell filling the row; repeat with the cursor in the quantity
   - Items: the products table in an item's pane; rename and usual unit in the row, move, merge and delete with their undo messages; delete of an item with products refused
   - Units tab: rename, merge, delete; a measure offering nothing
4. **One end-to-end test, offline and by keyboard only.** Prior art: the milestone 4 to 6 flows. Create a product and a unit from the quick line, enter `potato x1.21 kg *9.62` and a sized pack, restart the browser, type the same item again and see the hint from the earlier line, move the product to another item on the Items page and see the transaction's item change.

Stories: the batch grid at a narrow pane with Event and Note folded into More, the suggestion popover (one list, the three groups, the item field of "Create product …", many rows), the products table (filled, empty, a refused name), the Units pane for a measure and for a counted unit, and new cases for the batch grid (the five quantity columns, dearer, cheaper and nothing to compare, a refused quantity), "Reads as" (quantity, filled unit, amount worked out), the quick line with the hint inside (this shop, another shop with date, with a proposal, long text), the details pane and the day card.

## Out of Scope

- The price history page and any list of earlier prices (milestone 13). Only the one hint is shown.
- Barcode, shop article number and a brand list (later versions).
- `!refund` on a line, and transfers and debts refusing an item, product and quantity (milestones 8 and 9).
- Scanning and its "quantity times unit price" check (milestone 12).
- The `import_id` column on products (milestone 15).
- Converting a stored quantity to another unit, or changing old transactions when a product's usual unit changes.
- User-made measures or conversions between counted units (a "dozen").
- Creating a product or a unit on the Items page or the Units tab.
- A hint across currencies, across different products of one item, or across an item's parent and children.
- Recalculating the amount when the quantity changes.
- Seeding counted units.

## Further Notes

**Choices the planning documents leave open**, accepted by the user on 2026-12-22:

1. Products are tidied on the Items page, not on a page of their own. (Where on that page was settled by the prototype, below.)
2. Counted units are tidied on a Units tab of the Lists page.
3. "Create product …" asks for the item. (How was settled by the prototype, below.)
4. No counted unit is seeded; the milestone names only the six measures as built-in rows.
5. A product takes its usual unit and size from the first line that gives it one, and is changed after that only on the Items page.
6. Product names and item names share one set of names, because they are typed in one field.
7. The hint for a product uses that product only; the hint for an item alone uses its purchases with no product.
8. The proposed amount is a suggestion taken with Tab or Enter, never saved untaken, and only for counted units, as the feature scope says.
9. A counted unit is never merged into a measure.
10. A size needs a counted unit and its own unit; `x2 kg (40 item)` and `x2 pack (40)` are unreadable.
11. The unit is filled only when a quantity is typed; a line with no `x` stores no unit.
12. Replaced by the prototype, below: the quantity is three cells.

**The prototype** is on the branch `prototype/quantity-units-and-products` (worktree `money-tale-prototype-quantity`): run `pnpm prototype:quantity` there and open `/prototype-quantity?variant=B`. The user chose variant B, "Price sheet", on 2026-12-22: the quantity as Qty, Unit and Size columns with "Per unit" and "Last"; the hint as muted text inside the quick line; products and items in one grouped list with "Create product … of [item]" in one row; and on the Items page a products table inside the item's pane. A (one quantity cell, the hint under "Reads as", products nested in the Items list) and C (two-line rows, a price card, tabs for Items, Products and Units) were not chosen. Its code is not to be copied: it has no tests or storage, its reader and hint are rough, and it has no keys in the suggestions.

**Asked for by the user with that choice:** the quick line's suggestions are a popover for every list, because suggestions in the page's flow push the layout up and down.

**Settled with variant B**, accepted by the user on 2026-12-22: "Reads as" stays the full panel it is today (the prototype shrank it to one sentence; the user likes the panel); the Per unit cell is typed into and `*` leaves the amount cell; the Last cell is skipped by the keys and its shop and date show under the grid; the grid is compact and never scrolls sideways on a desktop, with Event and Note folding into More when it is narrow (the user's own rule); Merge of a product may pick a product of another item; the slip's fields and the cells use the same popover. The user asked what separates an item from a product, heard that a product is close to a child item with a stored size, and chose to keep products for now. The item field of "Create product …" starts empty; the user did not answer that one, so it is the default.

**Done-when lines and where they are proven:** the two quick lines in the reader tests; "picking a product fills…" in the reader and cell tests; the two hint lines in the hint tests; "changing a product's usual unit" and "moving a product" in the products database tests; the six measures in the migration and units database tests.

**Known limits and departures**, from the code review:

- A saved quantity with no unit is written back as `x2`, as the quick line has no way to say "no unit". Read again it takes the unit of the item or product, if there is one.
- There is no query for the latest transactions of one product, because a product has no pane to show them.
- The price per unit is a column of the grid and a row of the details. "Reads as" shows a price only when `*` is typed, and the day cards show the quantity with no price.
- Undoing a product's move or merge follows the comments of ticket 09: the item goes back to every transaction the product has at that time, not only to the ones that were changed, so a transaction and its product always have the same item.
- A pick fills the category only on a row that is not saved yet. Ticket 08 filled it on saved rows too; that was taken back, because an income category would turn the sign of a saved amount.
- A saved row does not remember whether its unit was typed. When it is given a product with no usual unit, the product takes the row's unit, also one that was filled in.

**When this ships:** tick the boxes in `docs/milestones/07-quantity-units-and-products.md` and check its common list in `docs/milestones/README.md`. Add the new tables and columns to the released list in the schema test. In the feature scope, say that products are tidied on the Items page and units on the Lists page, that product and item names are unique together, and that a size needs a counted unit. The architecture document's lines about the items and lists features get products and units, and its shared list gets the measures module.
