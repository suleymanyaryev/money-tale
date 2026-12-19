# Products, quantity, units and price history

Type: grilling
Status: open
Blocked by: 03

## Question

How are quantity, unit and exact product recorded so that price per unit can be followed over time, with no extra typing?

- Unit list: `kg`, `item`, `pack`, `bottle`, `can`, `tetrapack`, `bar`, `bunch`, `pair`. Fixed list or free text? Pack sizes such as `x1 3kg pack`, `x2 pack (40item)`, `x1 20litr bottle`: what is compared in price history?
- "Kinds of labels" made the item (Potato, Labneh cheese) its own field with an optional parent. Is an exact product (brand, size, barcode or shop article number) a further record under an item, or is item plus brand text enough? What does picking an item or a product fill in (category, unit, last price)?
- Shops: the shop is its own kind, one per receipt. What is recorded about it?
- What price history shows: price per unit per product, per item, per shop.

Already decided in "Transaction shape": a transaction stores the paid amount and an optional price before discount, and both are available to price history. A single transaction may have a shop with no receipt.
