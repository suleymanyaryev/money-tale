# 10: The last price hint in the quick line

**What to build:** While a line has an **Item** or **Product**, the app shows what was paid for it last time, inside the quick line after the typed text and in a muted colour: `last 9.20/kg here, 12 Dec`, or `at Kamil, 2 Dec` when the last purchase at this shop does not exist. It compares only what can be compared: 500 g with 1 kg, a pack of 40 with a pack of 56 by the piece, and never a pack with a kilogram.

For a counted unit with a typed quantity and no amount, a small `Tab 300.00` chip proposes quantity times the last price. Tab writes the number into the text. It is never saved untaken.

Spec: `../spec.md` (Database functions: Transactions, the query for the hint; The hint; user stories 57 to 75). Look: the quick line of variant B of the prototype.

**Blocked by:** 07

**Status:** resolved

- [x] A query gives the earlier purchases of one item and one product, or of the item with no product: money out only, with a quantity, newest first
- [x] The hint is a pure function built test-first: purchases, the line's shop, currency, unit and size in; the price, the unit it is per, the shop, the date, whether it is the line's shop, and the proposal out
- [x] The newest comparable purchase at the line's shop wins; with none there, the newest anywhere, with its shop and date (a done-when line)
- [x] 500 g compares with 1 kg and 330 ml with 1 l; a sized pack compares by what is inside; a pack with no size compares only with the same unit with no size, never with a kilogram (a done-when line)
- [x] The price is shown per the line's own unit when it has one (a measure per the base of its kind), else per the unit of the last purchase
- [x] No hint when nothing compares; purchases in another currency, money-in lines and the row being fixed are left out; the paid amount is used when there was a discount
- [x] A product's hint uses that product only; an item's hint uses its purchases with no product
- [x] The hint is muted text inside the quick line at its right end; it takes no space of its own, moves nothing, and is cut short when the typed text needs the room
- [x] The proposal chip shows only for a counted unit with a typed quantity and no amount; Tab writes the amount into the text; Enter on a line with no amount saves nothing
- [x] No amount is proposed for a measure
- [x] "Reads as" stays the panel it is today and does not show the hint
- [x] The quick line has stories with the hint: this shop, another shop with its date, with a proposal, and long typed text

## Comments

Choices where the spec is silent:

- "Earlier" is decided by the line's date: a line on a past day does not see later purchases. A saved row gives its creation time too, so it is after what came before it on its day and never sees itself. That is how the row being fixed is left out.
- A line with a quantity and no unit compares only with purchases with no unit. The newest purchase decides the unit only while the line has no quantity either.
- The proposal is the shown (rounded) price times the quantity, the same as typing `*` and that price. A proposal that would be zero is not made.
- A line with an unreadable piece shows the hint but no chip, because the piece may be a mistyped amount.
- The chip is not shown while suggestions are open, as Tab is theirs. It can also be clicked, for a phone with no Tab key.
- Tab writes the amount at the end of the line, or before its note.
- A purchase with no shop gives `last 9.20/kg, 12 Dec`. A date of another year than the line's has the year.
- Stories mock `useLiveQuery` (`.storybook/preview.tsx`), because the quick line now reads the database itself.
