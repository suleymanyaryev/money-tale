# Items and products: how to set them up

How to name and nest what you buy, so prices compare well later.

## The three levels

| Level | What it is | Example |
|---|---|---|
| Parent item | A loose group, only for browsing | Beverage |
| Item | The thing you'd swap brands within | Cola |
| Product | One exact thing on the shelf, brand and size in its name | Pepsi 0.5l |

That's as deep as it goes. A parent item can't have a parent of its own.

## Picking the item

The item is the level where prices get compared, so this choice matters most.

- Ask: "if this brand were sold out, what else would I buy instead?" Everything you'd accept belongs to one item. Pepsi and Coca-Cola are both Cola.
- Don't use a brand as the item. With the item Pepsi you can never see Pepsi beside Coca-Cola.
- Don't go too wide either. With the item Drink, cola, juice and water share one price list, and that tells you nothing.
- Bazaar goods (potato, tomato) are an item with no product.

## Naming the product

- Brand first, then what tells it apart, then the size: `Pepsi 0.5l`, `Pepsi Zero 1.5l`, `Persil 3kg`.
- One product per size. `Pepsi 0.5l` and `Pepsi 1.5l` are two products. Each remembers its own unit and size, and both still compare per litre.
- A product and an item can't have the same name. So if the item is Cola, no product can be called just "Cola".
- There's no brand field. The brand lives only in the product name, so keep its spelling the same.

## Using the parent item

- Use it only to group items you'd like to look through together: Beverage > Cola, Beverage > Juice.
- Put purchases on the child item, not on the parent.
- It's optional. An item with no parent works the same everywhere else.
- It's not a category. The category says where the money went (Snacks, drinks & junk food). The parent item says what kind of thing it was.

## Quantity, unit and size

Without these there's no price per unit, so fill them every time.

- **Packed goods:** count the packs and say what's inside one. 4 bottles of 0.5 l is `x4 bottle (0.5 l)`.
- **Loose goods:** just the measure. 1.21 kg of potato is `x1.21 kg`.
- **Always give the size of a packed thing.** With it, the price is per litre, kg or piece, and a small and a big pack compare fairly. Without it the price is per bottle, whatever the bottle holds.
- **Keep one counted unit per kind of pack.** Pick `bottle` and stay with it. Don't mix in `btl` or `item` for the same thing.
- `l` and `ml`, or `kg` and `g`, are fine to mix. The app converts them.
- Set the shop too. That's how you see where a thing is cheapest.

## A full example

Set up once, on the Items page:

1. Press "+ New" and add the item Beverage. Then add Cola the same way, with Beverage as its Parent.
2. With Cola chosen, press "+ New product", type `Pepsi 0.5l` and press Enter.
3. In its "Usual unit and size", type `bottle (0.5 l)` and press Enter. If you don't have the unit `bottle` yet, press "Create unit “bottle”" under it.

The product fills in the unit and the size, so the first purchase needs only the rest:

```
pepsi 0.5l x4 20 /snacks shop:Ak_gaya
```

From then on it fills in the category too:

```
pepsi 0.5l x4 20
```

With the price per bottle in place of the total:

```
pepsi 0.5l x4 *5
```

## When it goes wrong

All of this is fixed on the Items page, and old transactions follow:

- **A product under the wrong item:** move it. Every transaction of it moves too.
- **Two names for one thing:** merge them. One stays and gets all the transactions.
- **A wrong usual unit or size on a product:** change it there. Old transactions keep what they had.

## What to expect

While you enter a line, you see the last price. For the rest, open the item's price history: press `prefix h` on a transaction or on the Items page.

- It lists every purchase of the item, with the last, lowest and highest price and a chart. You can narrow it to one product or shop.
- A parent's page shows all its child items together.
- Purchases in different comparable units (per litre, per bottle) are never compared. You switch between them.
- A purchase with no quantity isn't listed. The page only says how many there are.

## For agents

- Rules this guide rests on: `docs/planning/feature-scope.md`, sections "Items, products and quantity", "Quick line" and "Price history". Terms: `GLOSSARY.md`.
- The rules are the app's. "Picking the item", "One product per size" and "Put purchases on the child item" are advice, not enforced.
- Update this guide when those rules change.
