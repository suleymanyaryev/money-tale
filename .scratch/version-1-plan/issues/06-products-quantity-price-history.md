# Products, quantity, units and price history

Type: grilling
Status: resolved
Blocked by: 03

## Question

How are quantity, unit and exact product recorded so that price per unit can be followed over time, with no extra typing?

- Unit list: `kg`, `item`, `pack`, `bottle`, `can`, `tetrapack`, `bar`, `bunch`, `pair`. Fixed list or free text? Pack sizes such as `x1 3kg pack`, `x2 pack (40item)`, `x1 20litr bottle`: what is compared in price history?
- "Kinds of labels" made the item (Potato, Labneh cheese) its own field with an optional parent. Is an exact product (brand, size, barcode or shop article number) a further record under an item, or is item plus brand text enough? What does picking an item or a product fill in (category, unit, last price)?
- Shops: the shop is its own kind, one per receipt. What is recorded about it?
- What price history shows: price per unit per product, per item, per shop.

Already decided in "Transaction shape": a transaction stores the paid amount and an optional price before discount, and both are available to price history. A single transaction may have a shop with no receipt.

## Answer

Resolved with the user on 2026-12-20. The terms Product, Unit, Size and Price history are in `GLOSSARY.md`.

### Quantity, unit and size

- Any transaction has three optional fields: a quantity (decimals allowed), a unit, and the size of one unit. All are empty by default.
- The price per unit is never stored. It is the paid amount divided by the quantity.
- Units are of two kinds:
  - Measures, built in and fixed: `kg`, `g`, `l`, `ml`, `m`, `m2`. The app converts between measures of the same kind (g and kg, ml and l).
  - Counted units, a list the user grows through autocomplete with a confirm: `item`, `pack`, `bottle`, `can`, `tetrapack`, `bar`, `bunch`, `pair`. They can be renamed and merged.
- The size says how much is inside one counted unit: a number and a unit (3 kg, 40 item, 20 l). `x2 pack (40item)` is quantity 2, unit pack, size 40 item.
- A transaction may have a quantity and no item (3 taxi rides). It is shown but takes no part in price history.
- Entry may take the quantity and the price per unit and work out the amount (`1.21 kg × 9.62`). Only the paid amount and the quantity are stored. How it is typed is for "One-line entry syntax".

### Product

- A product is an optional record for an exact thing (Persil 3kg, Sleepy newborn 40). It has a name, belongs to exactly one item, and remembers its usual unit and size.
- A transaction has at most one product, and then always has that product's item. Bazaar potatoes have an item and no product.
- The brand is part of the product name. There is no brand list, barcode or shop article number in version 1.
- Product names are unique across the whole list.
- Each transaction stores its own quantity, unit and size. The product's usual unit and size are only defaults for the next entry; changing them never changes old transactions.
- Moving a product to another item moves every transaction of it to that item. Merging two products keeps one and moves all transactions to it. An item or product can be deleted only when no transaction uses it.

### What picking fills in

- One field searches items and products together.
- Picking an item fills the category and unit last used with it.
- Picking a product fills its item, the category, the unit and the size.
- Neither fills the amount. The last price per unit is shown as a hint beside the amount, with the shop and date it comes from. For a counted unit the app proposes quantity × last price, which the user accepts or types over.
- The hint is the last price at the current shop when there is one, otherwise the last price anywhere. It uses only purchases in a unit comparable with the one being typed.

### Shop

- A shop is a name only, with rename and merge. Two branches are two shops only if the user names them so. No address and no shop kind.

### Price history

- One page per item. It lists every purchase with date, shop, product, quantity and price per comparable unit, and shows the last, lowest and highest price. It can be narrowed to one product or one shop.
- A parent item shows all its child items together.
- With a size, the comparable unit is what is inside (per kg, litre or piece: 2 packs of 40 for 300 is 3.75 per piece). Without a size it is the counted unit (per pack).
- Purchases are grouped by comparable unit and never compared across groups: everything that reduces to kg in one group, plain packs in another.
- The price is the paid price per unit, with the price before discount beside it when there is one. Refunds are left out. A purchase in another currency is shown in the main currency with that transaction's own rate.
- Charts are for "Reports".
