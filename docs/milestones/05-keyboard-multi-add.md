# 5. Keyboard multi-add

**Goal:** enter a whole shopping trip in one go.

## Scope

- A grid with item, category, quantity, amount, price per unit and wallet
- One date and wallet for all rows, with the wallet changeable per row
- Enter for a new row, arrows to move, Backspace on an empty item to remove the row, `Cmd+Enter` to save all
- Category icon on each row as soon as the category is known or guessed
- The same amount rules as quick add: sums and other currencies
- Pasting rows from a spreadsheet
- Unsaved rows kept if the app closes
- A phone version with stacked rows

## Not included

- Receipt photos (milestone 8)
- Editing existing transactions in the grid

## Done when

- [ ] Ten items can be entered and saved without the mouse
- [ ] Saving adds all rows or none, and one Undo removes the whole batch
- [ ] Rows with missing details are marked and never dropped silently
- [ ] Closing and reopening the app brings back unsaved rows
