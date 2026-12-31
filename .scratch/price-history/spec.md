# Price history

Status: resolved

A page that shows what you paid for an item over time, so you can see how its price moved and where it's cheapest.

- You open it from an item: `prefix h` on a transaction row, on the Items page, or on a product there.
- It lists every purchase of the item with its price per litre, kg, piece or pack.
- It shows the last, lowest and highest price, and a line chart.
- You can narrow it to one product or one shop.
- Nothing new is stored. It's all worked out from your transactions.

## For agents

Milestone: `docs/milestones/13-price-history.md`, tracked by GitHub issue #13 ("13. Price history"), which this work closes. Its done-when checks are the acceptance criteria of this spec. Product rules: the section "Price history" of `docs/planning/feature-scope.md`, with "Items, products and quantity", "Currencies and rates", "Refunds and periods" and "Moving by keyboard". Terms: **Purchase**, **Comparable unit** and **Price history** in `GLOSSARY.md`. Decisions already made: `docs/adr/0001-one-transaction-per-item.md`, `docs/adr/0004-the-amount-is-signed.md`, `docs/adr/0005-navigation-keys-sit-behind-a-prefix.md`. The look: the local branch `prototype/price-history`, layout B ("Chart first"), run at `/prototype/prices?variant=B&data=cola`.

## Problem Statement

I record what I buy with its quantity, unit, size and shop, but the app only ever tells me one thing back: the last price, while I type a line. I can't see whether cola got dearer over the year, what the cheapest I ever paid for potatoes was, or which shop sells Pepsi for less. To find out I would search for the item and divide amounts by quantities in my head, and a 0.5 l bottle and a 1.5 l bottle would not compare at all.

## Solution

A price history page for one **Item**. It is reached only from an item, never from the navigation: `prefix h` on a transaction row that has an item, `prefix h` on the Items page for the chosen item, and `prefix h` on a product row there, which opens the page narrowed to that **Product**.

The page reads top to bottom, in one column on every width:

1. The item's name, with its parent before it when it has one ("Beverage > Cola"), and a way back.
2. A product picker and a shop picker.
3. A switch between **Comparable units**, only when the purchases shown are in two or more ("per l", "per bottle"). One group shows at a time, and prices of two groups never share a screen.
4. A line chart of the paid price per comparable unit, one point per **Purchase**. Dashed lines mark the lowest and the highest price, and a dot marks the last.
5. A caption under the chart: the last, lowest and highest price, each with its date, shop and product.
6. The purchases, newest first: date, shop, product, quantity with its unit and size, and the price per comparable unit, with the price before discount struck through beside it. The rows of the last, lowest and highest price are tagged.
7. One muted line that says how many purchases have no quantity and so aren't shown.

Every price is in the **Main currency**, each purchase converted with its own **Rate**. A **Refund** is never on the page. A parent item's page holds the purchases of its child items together with its own, and each row names its item.

## User Stories

Opening the page

1. As the user, I want `prefix h` on a transaction row with an item to open that item's price history, so that I can check a price right after I notice it.
2. As the user, I want that to narrow the page to the row's product when it has one, so that I see the exact thing first.
3. As the user, I want the page not narrowed to the row's shop, so that the other shops stay in view to compare.
4. As the user, I want a link beside the last price in the details of a transaction, so that I can get there with the mouse too.
5. As the user, I want `prefix h` on the Items page to open the price history of the chosen item, and a button in the item's pane that does the same.
6. As the user, I want `prefix h` on a product row of the Items page to open the item's page narrowed to that product.
7. As the user, I want the key hidden and doing nothing on a row with no item, so that it never opens an empty page.
8. As the user, I want the command in the command palette and in the list of keys, so that I can find it.
9. As the user, I want the page to have its own address, so that Back, reload and a second tab all work.
10. As the user, I want the cursor on the newest purchase when the page opens, so that the arrows work at once.

The purchases

11. As the user, I want every purchase of the item listed with its date, shop, product, quantity and price per comparable unit, so that I can read the whole history.
12. As the user, I want the newest first, and two of one day in the order I entered them, newest on top.
13. As the user, I want 2 packs of 40 for 300 shown as 3.75 per piece, so that packs of different sizes compare.
14. As the user, I want a purchase with no size priced per its counted unit (per pack), since there is nothing else to divide by.
15. As the user, I want `l` and `ml`, and `kg` and `g`, to land in one group, priced per litre and per kg.
16. As the user, I want a quantity typed with no unit to form its own group, "no unit", so that those purchases are still comparable with each other.
17. As the user, I want a purchase with no quantity left out, and one line that says how many aren't shown, so that I know why a purchase I remember is missing.
18. As the user, I want a refund left out entirely, also from that count.
19. As the user, I want an income with an item left out, so that selling something is not a price I paid.
20. As the user, I want a purchase dated after today and a "to finish" purchase to count like any other, as they do in the transaction list.
21. As the user, I want a purchase from an archived wallet or category to count, so that archiving never rewrites my prices.
22. As the user, I want the paid price shown, with the price before discount struck through beside it when there is one.
23. As the user, I want a purchase in another currency shown in the main currency with the rate it was saved with, so that changing a rate today moves no old price.
24. As the user, I want the quantity written as I type it, `x4 bottle (0.5 l)`, so that I recognise it.
25. As the user, I want "No shop" and no product text where a purchase has none.
26. As the user, I want Enter on a purchase to open that transaction on the Transactions page, so that I can fix a wrong quantity, and Back to bring me to the price history again.

Groups

27. As the user, I want purchases per kg and per pack of one item in separate groups that are never compared.
28. As the user, I want one group at a time with a switch between them, so that the page stays short.
29. As the user, I want the switch only when there are two or more groups.
30. As the user, I want the page to open on the group of the newest purchase, and the groups ordered by their newest purchase.
31. As the user, I want the groups named "per kg", "per l", "per bottle" and "no unit".

The three prices

32. As the user, I want the last, lowest and highest price of exactly the purchases listed, so that they follow the group, the product and the shop I chose.
33. As the user, I want each of the three with its date, shop and product, so that the lowest price tells me where it was.
34. As the user, I want "last" to be the newest by date and then by when it was entered.
35. As the user, I want the newest purchase to win a tie for lowest or highest, so that the answer is the most useful one.
36. As the user, I want the rows of the last, lowest and highest price tagged in the list.

The chart

37. As the user, I want a line of the paid price over time with a point per purchase, so that I see the drift.
38. As the user, I want the lowest and highest marked with dashed lines and the last with a dot, so that the three prices have a place on the chart.
39. As the user, I want a tip on a point with its date, shop, product and price.
40. As the user, I want two purchases of one day as two points on that day, so that the dates stay true.
41. As the user, I want a single purchase drawn as one dot, and no chart when there is nothing to draw.
42. As the user, I want the chart readable in the light and the dark theme and on a phone.
43. As the user, I want to reach the chart by keyboard and step through its points.

Narrowing

44. As the user, I want to narrow the page to one product, so that the line shows one thing's price and not the swing between a small and a big bottle.
45. As the user, I want to narrow the page to one shop, so that I see what that shop charged.
46. As the user, I want the pickers to list only products and shops that have a purchase of this item, plus "No product" and "No shop" when such purchases exist.
47. As the user, I want a picker hidden when it has nothing to offer: the product picker for bazaar goods, the shop picker when no purchase has a shop.
48. As the user, I want "No purchases match" with the pickers still there when a product and a shop together leave nothing.
49. As the user, I want the group switch to follow the narrowing, and the page to fall back to the group of the newest purchase left when my group is gone.
50. As the user, I want narrowing to change the address without adding a Back step, so that one Back always leaves the page.

Parent items

51. As the user, I want a parent item's page to show the purchases of all its child items together, so that I can look through Beverage as a whole.
52. As the user, I want each row there to name its item.
53. As the user, I want purchases made on the parent itself shown too, so that none is unreachable.
54. As the user, I want the product picker there to list the products of all the children.
55. As the user, I want a child item's page to show its parent before its name.

Empty and broken

56. As the user, I want "No purchases yet" on an item I never bought with a quantity, and nothing else on the page.
57. As the user, I want "This item is gone" with a link to Items when the address names an item that no longer exists.
58. As the user, I want a product, shop or group in the address that no longer fits dropped quietly, so that an old link still shows the item.
59. As the user, I want the page to update when a purchase is added or changed in another tab.
60. As the user, I want the page on a phone in the same order, with each purchase on two lines.

## Implementation Decisions

Shape

- A new feature, prices, with one page mounted by a new route, `/prices`. It has no entry in the sections list. It is one **Pane**: not a list-and-pane page. The page writes nothing.
- The page is layout B of the prototype. Prototype code is not copied in: it was written without tests or the layer rules, it nudges same-day points apart, and it writes the quantity with `×`. The page writes it with `x`, as the quick line does.
- The whole state is in the address: `item` (required), and `product`, `shop` and `per`, each only when set. `product` and `shop` hold an id or `none`. `per` holds the id of the comparable unit (`kg`, `l`, `m`, `m2` or a counted unit's id) or `none` for "no unit". Nothing goes to storage or to a store.
- Changing a picker or the group replaces the history entry. Opening the page and opening a transaction from it push one.
- A value of `product`, `shop` or `per` that matches nothing shown is ignored when read: the page shows as if it were not set, and the address is not rewritten until the user next changes something.

Numbers

- `src/db` fetches rows and pure `logic` does everything else. One read, in an entity module of its own for prices: the purchases of a list of item ids. A purchase is a transaction with `amount` below zero, an item and no refund mark. The read returns per row its id, date, time of entry, wallet (for opening it), amount, rate, price before discount, quantity, unit, size, item, product, shop and the names the row shows. It is a live query. The item's own id and the ids of its children are worked out from the items list, so a parent and a child use the same read.
- One pure function takes the rows, the item, the three address values and the names, and returns the whole page as data: the choices of each picker, the groups in order, the chosen group, the rows of the list with their prices and tags, the three prices, the chart points, and the count of purchases with no quantity. Text is made by small formatters beside it, as the last-price hint does.
- The comparable unit of a purchase is what `contentOf` of the shared quantity code calls `of`: the base of the measure inside (kg, l, m, m2), else the counted unit inside the size, else the counted unit, else nothing. Only purchases with the same one form a group.
- A price is the paid amount in the main currency over the amount bought in the comparable unit. The paid amount is converted per row with the row's own rate and the same rounding the search total and the reports use. The price before discount is worked out the same way from `price_before_discount`.
- A price is shown rounded to whole minor units. Lowest and highest are picked on the exact price (compared as fractions, not after rounding), and on a tie the newest wins. Newest means by date, then by time of entry.
- The order of work is: take the item's purchases, drop those with no quantity (counted for the last line, within what the pickers leave), apply the product and shop pickers, group by comparable unit, pick the group. The pickers' choices come from all purchases of the item that have a quantity, not from the narrowed set. The groups come from the narrowed set.
- The maths that both the page and the last-price hint need (what a purchase holds, a price per comparable unit, which unit a price is shown per) is taken from the hint's logic into the shared quantity code, so that neither feature imports the other. The hint itself does not change: it still compares only purchases in the same currency.

Chart

- Recharts, already a dependency. One line, with a point per purchase, on a time axis: two purchases of one day sit on that day in the order they were entered. Two reference lines with their labels for the lowest and the highest, and a marked dot for the last. With one purchase it is a single dot. With none it is not rendered.
- The look and the tip that every chart shares live in the Reports feature today. They move to shared code, so that both features use them and neither imports the other.
- The chart's code loads when the page is first opened and is cached for offline use, as the Reports charts are.
- The chart has a name for assistive technology, takes focus, and answers the left and right arrows with the date and price of the point, as the Reports charts do.

Page parts

- The heading is the item's name, with "Price history" beside it and the parent's name before it for a child item. The back control does what the browser's Back does.
- The pickers are the shared select. Each has "All products" or "All shops" first, then the names in alphabetical order, then "No product" or "No shop" when such purchases exist. A picker with only its "All" entry is not rendered.
- The group switch is a row of buttons, one per group, rendered only with two or more. If no shared primitive fits, a new one is made with its story.
- A row of the list is focusable. Up and Down move between rows, Enter opens the transaction through the public entry of the Transactions feature that the Reports page already uses, which chooses the exact transaction. Tab reaches the pickers, the switch and the chart.
- On a parent's page a row names its item. On a phone a row folds to two lines and the tags become dots.
- States: "No purchases yet" when the item has no purchase with a quantity (the count line still shows when some have none); "No purchases match" when the pickers leave nothing; "This item is gone" with a link to Items when `item` names no item; nothing, never zeros, until the read has answered.

Keys

- `prefix h`, "Price history", is free on the Items and the Transactions page today. It is a **Page key** on the Items page with an item chosen: with the cursor in a product row it opens the page with `product` set, else without. On the Transactions page it works in the list and the details when the selected row has an item, and sets `product` when the row has one. It never sets `shop`.
- The Items pane gets a "Price history" button, and the transaction details get a link beside the last price. Both show the key while the app is armed.
- Every command is in the command palette and the shortcuts dialog, and says `usable` the way the coding standards ask.

Tabs and storage (the list of `CODING_STANDARDS.md`)

- A second tab holds its own page in its own address. A refreshed, reopened or duplicated tab reads the page from its address. A page brought back by Back shows that address. A sleeping tab shows live prices again when woken, since the read is a live query. A tab on the old version has no price history page until it updates. No save runs on this page, and nothing is left behind when the tab closes.

Schema

- No table and no column. Nothing is added to the backup.

Documents

- `docs/planning/feature-scope.md`, "Price history": the rules settled here that it does not hold yet (what a purchase is, purchases with no quantity, the "no unit" group, one group at a time and how it is chosen, what the three prices cover and their ties, the pickers, a parent's own purchases, how the page opens, all time only).
- `docs/guides/items-and-products.md`: "What to expect" says what the page does, not that it is coming, and its "For agents" drops the note about milestone 13.
- `docs/code-map.md`: the new feature, the new read and the moved shared code.
- `docs/milestones/13-price-history.md`: its boxes, after the whole branch is checked.

## Testing Decisions

A good test checks what the user can rely on: these purchases give this list, these three prices and these groups. It does not check which SQL ran, how components are split or what the chart draws.

The seams are those of milestones 4 to 14, and the user agreed to them in the grilling. No new seam.

1. **Pure functions (main seam).** Prior art: the last-price tests, the report tests.
   - the done-when numbers: 2 packs of 40 for 300 is 3.75 per piece; 1.21 kg for 6.05 is 5.00 per kg
   - groups: kg and pack apart; `ml` and `l` together; "no unit"; order by newest purchase; the group the page opens on
   - a discount: the paid price and the price before it
   - another currency with its own rate, agreeing with the search total to the minor unit
   - last, lowest and highest: under each picker and group; a tie; two prices that round the same but differ
   - the pickers' choices: only what has purchases; "No product" and "No shop"; nothing to offer
   - a product and shop that leave nothing; a group lost to narrowing; values that match nothing
   - a parent with children and purchases of its own
   - the count of purchases with no quantity, within what the pickers leave
   - one purchase; none
   - the hint's own tests still pass after its maths moved
2. **The read on real SQLite.** Prior art: the reports read tests.
   - a refund, an income with the item, a transfer and another item's purchase are left out
   - a purchase dated after today, a "to finish" one and one from an archived wallet are in
   - a list of item ids gives the purchases of each
3. **The page, rendered with the read replaced.** Prior art: the Reports and Items page tests.
   - Up, Down and Enter on rows, and where the cursor starts
   - the address there and back: each picker and the switch replace the entry; broken and stale values
   - the three empty states; nothing before the answer
   - `prefix h` on the Items page (item, product row) and on the Transactions page (a row with and without an item, with and without a product)
4. **One end-to-end test, in Chrome, by keyboard.** Prior art: the milestone flows. Enter two purchases of one item at two shops, press `prefix h` on a row, read both rows and the three prices, narrow to a shop, go Back. No WebKit run: nothing here touches storage, tabs, backup or offline.

No speed step: the read takes one item's rows by the index on the item.

Stories: a list row (plain, discounted, tagged, on a parent's page, at phone width); the chart (many points, one point, same-day points); the caption; the group switch. After a change of look, the story pictures are read in light and dark.

## Out of Scope

- Comparing two items on one page, barcodes and shop article numbers: the milestone leaves them out.
- A table of shops side by side: the lowest price names its shop, and the shop picker gives the rest.
- A line per product on the chart: narrowing to a product gives the clean line.
- A date range: the page is always all time.
- Narrowing a parent's page to one child: the child has its own page.
- The original amount beside a converted price: the transaction is one Enter away.
- Changing the last-price hint, also its same-currency rule.
- Editing a transaction on the page, and an entry in the navigation.
- A new part of the Transactions address: the existing way to open one transaction is enough.

## Further Notes

- The grilling settled that Enter on a row opens Transactions filtered to the item and the date, because the address there cannot name one transaction. While writing this spec it turned out the Transactions feature already exports a way to open one exact transaction, which Reports use. The spec uses that: it is less work and lands on the row itself.
- The prototype showed that with all products the line swings between small and big bottles. That is true data and stays. It is why the row key narrows to the product.
- The changelog lines wait for the changelog session with the user after the last ticket. Then the boxes of `docs/milestones/13-price-history.md` and of "Every milestone is done only when" are ticked.
- `GLOSSARY.md` got **Purchase** and **Comparable unit** during the grilling.
