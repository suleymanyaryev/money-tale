# 4. Entering single lines

**Goal:** type the day's spending and income by keyboard, one line per transaction.

This milestone builds the entering place and the quick line with the basic fields: date, wallet, amount, category, item, note and the "to finish" mark. Milestones 5 to 9 add the other fields to the same rows and the same line.

## Stories

- I open the app. It shows the day I last worked on, that day's entries, each wallet's balance, and the cursor ready for a new line.
- I type one line per transaction in the **Quick line** and it becomes a row of fields.
- I can also fill or fix any row field by field.
- I move between cells in any direction, as in a spreadsheet, with the arrows or `h` `j` `k` `l`.
- I see how the app reads my line while I type it, and which piece it cannot read.
- I never press Save, and closing the app loses nothing.
- When I catch up on earlier days, the date stays where I set it.
- I can say what a transaction bought by picking an **Item**.
- When I pick an item, the app fills in the category I used with it last time.
- I can rename, merge and delete items.
- I can delete without a confirm dialog and undo it right away.

## Rules

[The parts of a transaction](../planning/feature-scope.md#the-parts-of-a-transaction), [The entering place](../planning/feature-scope.md#the-entering-place), [Quick line](../planning/feature-scope.md#quick-line), and the item rules in [Items, products and quantity](../planning/feature-scope.md#items-products-and-quantity).

In the quick line this milestone reads: bare text for the item, `/` category, `$` wallet, a bare number or a sum for the amount, a lone `?`, `;` note and `date:`. A marker of a later milestone is shown as a piece the app cannot read.

## Not included

- People, events, tags and shops (milestone 5)
- Receipts, pasting several lines and "repeat the last row" (milestone 6)
- Quantity, units, products and the last price hint (milestone 7)
- Transfers, refunds, periods, the original amount and changing the rate (milestone 8)
- Debts and corrections (milestone 9)
- Looking at days through search, and changing many rows at once (milestone 10)

## Done when

- [ ] Ten single lines can be entered, fixed and deleted without the mouse
- [ ] A line with an expense category lowers the wallet's balance, and one with an income category raises it
- [ ] A line with no category is saved, marked "to finish", and counts as money out
- [ ] A line in a wallet of another currency keeps the rate valid on its date, and a later change of that rate leaves it unchanged
- [ ] A piece the app cannot read is highlighted with the reason, and Enter saves nothing until it is fixed
- [ ] "Create ..." makes a new item only when it is chosen; Enter alone never takes it
- [ ] Text left in the quick line, the date and the wallet are still there after the app is closed and opened
- [ ] Merging two items moves every transaction to the kept one
- [ ] The main currency and a wallet's currency are locked once a transaction exists

## Tables released

| Table | Columns |
|---|---|
| `transactions` | `date`, `wallet_id`, `amount`, `rate`, `category_id`, `item_id`, `note`, `to_finish`, `created_at`, `updated_at` |
| `items` | `name`, `parent_id`, `created_at`, `updated_at` |

Device settings added: unsent quick-line text, and the day and wallet last worked on.
