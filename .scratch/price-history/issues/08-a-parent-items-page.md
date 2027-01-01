# 08: A parent item's page

**What to build:** The page of a parent item, such as Beverage, shows the purchases of all its child items together, with the parent's own, and each row says which item it is. A child's page shows its parent before its name.

Spec: `../spec.md` (Solution, last paragraph; Implementation Decisions, "Numbers" (the item ids), "Page parts"; user stories 51 to 55).

**Blocked by:** 05

**Status:** resolved

- [x] For an item with child items, the page reads the purchases of the item itself and of every child, worked out from the items list. A parent can have no parent, so there is one level only
- [x] Each row of a parent's page names its item, also a purchase made on the parent itself. On the page of an item with no children the rows do not name the item
- [x] The product picker of a parent's page lists the products of all its children that have a purchase, and the shop picker the shops of all those purchases
- [x] Groups, the three prices and the chart (as far as their tickets are merged) are worked out over the parent's and the children's purchases together
- [x] The heading of a child item's page shows the parent's name before the item's ("Beverage > Cola"). A parent's and a lone item's heading show the name alone
- [x] On the Items page, `prefix h` and the button on a chosen parent open the parent's page
- [x] An item whose children are all moved away or deleted while the page is open shows its own purchases, without a reload
- [x] On a phone the item's name is part of the row's second line and nothing scrolls sideways
- [x] Tests: the pure function (a parent with two children and a purchase of its own; the pickers' choices) and the read with several item ids
- [x] Story: a list row on a parent's page

## Answer

A parent item's page now shows what you bought of all its child items, together with its own purchases, and each row starts with the item's name. A child's page has its parent before its name: "Beverage > Cola".

- Every criterion holds. The chart isn't merged yet, but it gets the same purchases as the list.
- The caption with the three prices doesn't name the item yet. It belongs to ticket 06, and is a small change.
- It was also walked through in the built app, in Chrome, with a second tab at 320 px: moving the children away and back changes the page at once, without a reload and without going blank.
- The keyboard stays in its row when a child is moved away. If that row was the child's, the next key puts it back on the newest row.
- Two products can't have the same name: the app refuses it across all items. So the product picker needs nothing to tell them apart.

### For agents

- `src/features/prices/logic/item-family.ts`: `familyOf(items, id)` gives the item, its parent's name and its members, and `purchasesOf(rows, members)` keeps their purchases and sets `itemName` on each when there are several members.
- `hooks/use-family-purchases.ts` reads them. While only the list of children changes, the rows of the last answer stay, without those of a child that left. For another item the page still waits for the answer.
- `itemName` is on every row of `priceHistoryOf`, and undefined on the page of an item with no children. `boughtText` does not include it: the row writes it in bold before that text. The caption (`three[mark].itemName` in `three-prices-caption.tsx`) and the chart's tip (07) can do the same.
