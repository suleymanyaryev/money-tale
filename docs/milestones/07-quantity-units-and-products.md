# 7. Quantity, units and products

**Goal:** record how much was bought and exactly which product, so prices can be compared later.

## Stories

- I can say what a transaction bought by picking an **Item** (Potato) or an exact **Product** (Persil 3kg) in one field.
- I can record how much I bought: a quantity, a **Unit** and the **Size** of one unit.
- I can type the quantity and the price per unit and let the app work out the amount.
- When I pick an item or product, the app fills in what I used with it last time and shows the last price as a hint.
- I can rename, merge and delete products, and move a product to another item.
- I can rename and merge counted units.

## Rules

[Items, products and quantity](../planning/feature-scope.md#items-products-and-quantity), and "Quantity and amount" in [Quick line](../planning/feature-scope.md#quick-line).

The rows get the quantity field (number, unit, size). The quick line now also reads `x` quantity with a unit and a size, and `*` for a price per unit. The bare text searches items and products together.

## Not included

- The price history page (milestone 13). This milestone only shows the last price as a hint
- Barcode, shop article number and a brand list (later versions)

## Done when

- [x] `potato x1.21 kg *9.62` stores 11.64 and a quantity of 1.21 kg
- [x] `x2 pack (40 item)` stores quantity 2, unit pack and size 40 item
- [x] Picking a product fills its item, the category, the unit and the size, and never the amount
- [x] The hint shows the last price per unit at the current shop, or the last price anywhere with its shop and date
- [x] The hint compares 500 g with 1 kg, and never a pack with a kilogram
- [x] Changing a product's usual unit leaves old transactions unchanged
- [x] Moving a product to another item moves every transaction of it
- [x] The six measures exist in every database and cannot be renamed, merged or deleted

## Tables released

| Table | Columns |
|---|---|
| `units` | `name`, `created_at`, `updated_at` |
| `products` | `name`, `item_id`, `unit_id`, `size_quantity`, `size_unit_id`, `created_at`, `updated_at` |
| `transactions` (added) | `product_id`, `quantity`, `unit_id`, `size_quantity`, `size_unit_id` |

Built-in rows created: the measures `kg`, `g`, `l`, `ml`, `m`, `m2`.
