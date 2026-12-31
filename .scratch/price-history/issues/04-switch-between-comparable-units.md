# 04: Switch between comparable units

**What to build:** An item bought per kg and per pack shows a switch, `[per pack] [per kg]`. The page opens on the group of the newest purchase, and the user changes to the other one. The two groups are never on screen together.

Spec: `../spec.md` (Solution, point 3; Implementation Decisions, "Shape" and "Page parts", the group switch; user stories 16, 27 to 31, 58). The look: branch `prototype/price-history`, layout B, the switch beside the pickers.

**Blocked by:** 03

**Status:** resolved

- [x] The pure function returns the groups of the purchases shown, one per **Comparable unit**, ordered by their newest purchase, and which one is chosen. After ticket 03 it lists only the group of the newest purchase and returns no groups
- [x] The switch is a row of buttons, one per group, named "per kg", "per l", "per bottle" (the unit's name), and "no unit" for quantities typed with no unit. It is not rendered with fewer than two groups
- [x] The chosen group is in the address as `per`: the id of the comparable unit, or `none` for "no unit". With no `per` the page shows the group of the newest purchase
- [x] Choosing a group takes the place of the history entry: after any number of changes, one Back leaves the page
- [x] A `per` that names no group of the purchases shown is ignored: the page shows the group of the newest purchase, and the address is left alone until the user changes something
- [x] The list and the count line hold only the chosen group's purchases. Potato bought as `x1.21 kg` for 6.05 and as `x1 pack` for 12: per pack shows one row at 12.00, per kg one row at 5.00, and no row of the other
- [x] The switch is reached with Tab, changed by keyboard, and has a name for assistive technology. When no shared primitive fits, a new one is made in the shared UI with its story
- [x] On a phone the switch wraps or scrolls inside itself and the page does not scroll sideways
- [x] Tests: the pure function (order, names, the chosen group, a stale `per`) and the rendered page (the address there and back, Back after two changes)

## Answer

An item bought in more than one unit now has a switch on its price history page, such as `[per pack] [per kg]`. The page opens on the unit of your newest purchase. One Back leaves the page, however often you switched.

- Every criterion holds, with one reading: the count line doesn't change with the switch. It counts all purchases with no quantity, as the spec's order of work says, because those have no price in any unit.
- The buttons look and work like Month, Year and All time on Reports: one Tab stop, and the arrows change the unit. Both pages now use one shared part. Reports looks the same as before, pixel by pixel, at 390 and 1280 px.
- With many units the buttons wrap onto more lines on a phone, and a very long unit name is cut with "…".
- A `per` that is a bare number, such as `per=5`, is dropped from the address when the page opens, as a broken `item` is. No unit has such an id. Any other `per` that doesn't fit stays in the address until you next change a picker or the unit.
- Also walked in the built app, in Chrome: Tab, the arrows, 320 px with nothing scrolling sideways, and Back.

### For agents

- The step is `groupedBy` in `src/features/prices/logic/purchase-groups.ts`. It takes the purchases that are left, newest first, so narrowing goes before it. `rows` holds only the chosen group.
- `priceHistoryOf(purchases, search)` takes the address values as its second argument.
- The shared part is `src/shared/ui/pill-choice.tsx`, and the view `components/group-switch.tsx`. In `prices-page.tsx` it stands beside the pickers of ticket 05, in one row that wraps. On a phone it is under them.
- A choice in either the pickers or the switch goes through one `change` in the page, which also drops a product, a shop or a `per` that fits nothing shown. So a `per` that a picker hides stays until the change after that one, and doesn't come back then.
