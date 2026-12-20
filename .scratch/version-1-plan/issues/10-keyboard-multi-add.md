# Keyboard multi-add grid

Type: prototype
Status: resolved
Blocked by: 09

## Question

How does entering many transactions by keyboard behave, so that 4 long receipts take about 15 minutes?

- What is shared by all rows (date, wallet, shop, home tag, event) and what is per row.
- Moving between cells and rows, what Enter and Tab do, repeating the previous row's values, a running total to check against the receipt total.
- Mixed entry in one session: expenses, income, transfers.
- Saving: each row at once or all together; what happens to a half-filled grid when the app closes.

From "One-line entry syntax": the quick line is one input that turns a typed line into a row of fields on Enter; the prototype has to show the quick line and the field-by-field row working together, the suggestions with Tab, the "Create ..." choice, the highlight on an unreadable piece, and pasting several lines. The header has no shorthand.

## Answer

Resolved with the user on 2026-12-20, by trying the prototype at [`../prototypes/keyboard-multi-add.html`](../prototypes/keyboard-multi-add.html) (one throwaway file, sample lists, keeps nothing). The shortcut keys named in the prototype are placeholders; the exact keys are chosen when it is built.

### Layout

- The rows are a grid of fields. The quick line is fixed at the bottom and new rows are added below the last one, in typing order.
- A row's fields: item or product, quantity (number, unit, size), amount, category, people, tags, event, wallet, note, and one "More" field. Beside them the row shows what is stored: the signed paid amount with currency, and the marks saved, "to finish", refund, or "not saved" with the reason.
- The rare fields (period, original amount, rate, price before discount, refund mark, "to finish" mark, and for a single line its date and shop) share the "More" field, written as in the quick line (`period:2026-11 was:25`). They do not get a column each.
- A transfer is one row that shows both wallets, both amounts and the fee.

### Shared and per row

- Single lines use the date and wallet shown at the top. Both stay as set until changed.
- One key starts a receipt: its header appears with the date and wallet prefilled and the cursor on the shop. While it is open, quick lines become its lines. The same key closes it, and lines typed after that are single lines again. A closed receipt can be continued. A receipt left with no lines disappears.
- The header fields (date, wallet, shop, tags, people, event, printed total, discount) are plain fields with suggestions, moved through with Tab and Enter. They are not part of the arrow grid.
- Every line shows its own full values. Changing a header value changes the lines that still had the old one.
- A transfer is refused inside an open receipt.

### Moving and editing

- A cell is either selected or being edited.
- Selected: the arrows or `h` `j` `k` `l` move one cell in any direction, across rows and across blocks. Up from an empty quick line selects the last row; Esc goes back to the quick line. Enter or `i` starts editing. Letters do not start an edit. A digit or Backspace clears the cell and starts a retype.
- Editing: Enter keeps the change and selects the same field one row down; Tab keeps it and selects the next field; Esc cancels. A value the app cannot read stays in the cell, marked, and is not kept.
- "Repeat the last row" adds a row with everything copied except quantity, amount and note, with the cursor in the quantity.
- "Empty row" adds a row to fill field by field.
- A row is deleted at once and one key brings it back.

### Suggestions

- Suggestions show while typing, in the quick line and in a cell. Up and Down choose; Tab or Enter takes the chosen one.
- In the quick line, Enter on a suggestion that already equals the typed text takes it and enters the line in one press.
- Enter never takes "Create ..." unless the user moved onto it with the arrows. Tab takes it directly.
- Added to "One-line entry syntax": when a marker's name is followed by more words, the longest known name wins and the rest is read as the item, so `@wife potato 5` works and the item need not come first.

### Quick line

- Under the quick line the app shows how each piece is read as it is typed, with the unreadable piece marked and the reason beside it.
- Several lines pasted at once: every readable line becomes a row, the others stay in the quick line.

### Total check

- The receipt's footer shows the number of lines, the paid sum, the printed total and the difference. A receipt can be closed while it is off. There is no total for the whole evening here.

### Saving

- There is no Save button. A row is saved when its line is entered and again whenever a field is changed.
- A row with no amount, or a debt with no direction or not exactly one person, is shown as "not saved" until fixed.
- Text still in the quick line is kept on the device until it is entered or cleared, so closing the app loses nothing.
