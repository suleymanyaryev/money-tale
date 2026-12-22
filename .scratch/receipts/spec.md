# Receipts

Status: ready-for-agent

Milestone: `docs/milestones/06-receipts.md`. Product rules: the sections "Receipts", "The entering place" and "Quick line" (with "On a receipt line") of `docs/planning/feature-scope.md`. Tables: `docs/planning/data-model.md`. Keys: `docs/adr/0005-navigation-keys-sit-behind-a-prefix.md`. Words in **bold** are defined in `GLOSSARY.md`. Builds on `.scratch/entering-single-lines/spec.md`, `.scratch/people-events-tags-and-shops/spec.md` and `.scratch/keyboard-navigation/spec.md`.

## Problem Statement

Most of my evening is long paper receipts, and the app only knows single lines. For a receipt of twenty lines I type `shop:Ak_gaya #home-ag` twenty times, or set the shop and the tag nowhere. When I am done I cannot tell whether I missed a line, because nothing compares my lines with the total printed on the paper. A discount on the whole receipt means working out twenty new prices by hand. If I find out later that I put the receipt on the wrong wallet or day, I have to fix every line. And I cannot paste lines I already have as text, or repeat a line that differs only in its amount.

## Solution

I start a **Receipt** with one key. Its header opens as a paper slip beside the grid with the date and wallet filled in and the cursor on the shop. I set the shop, tags, people and event once. From then on every quick line becomes a line of that receipt and takes those values. A line can still differ: `$cash` and `^wedding` replace the header's wallet and event, `#` and `@` add, and `#-home-ag` drops.

The foot of the slip counts the lines and shows the paid sum, the printed total I typed, and the difference. I can type a discount once, as a percent or as the paid total, and the app spreads it over the lines to the last tennesi. The same key closes the receipt, also while the sums differ.

I can continue a saved receipt later to add a line or change the header; a changed header value changes the lines that still had the old one. A line can be taken out, and a single transaction can be put in. On any line, in a receipt or not, `was:25` or `-10%` records a discount. I can repeat the last row with a new amount, and paste several lines at once.

Everything works by keyboard and with no connection, and an open receipt is still open after a restart.

## User Stories

Starting and closing

1. As the user, I want to start a receipt with one prefix key from any pane of the Transactions page, so that a new paper receipt costs one step.
2. As the user, I want the header prefilled with the add pane's date and wallet, so that I only type what is new.
3. As the user, I want the cursor on the shop when a receipt starts, so that I type the first thing on the paper first.
4. As the user, I want to close the receipt with the same key, so that I remember one key.
5. As the user, I want lines typed after closing to be single lines again, on the date and wallet I had set for single lines, so that the receipt does not leak into the taxi I add next.
6. As the user, I want to close a receipt whose sum differs from the printed total, so that the app never holds me up.
7. As the user, I want closing a receipt with no lines to leave nothing behind, so that a key pressed by mistake costs nothing.
8. As the user, I want to see at all times whether a receipt is open and which one, so that I know where my next line goes.
9. As the user, I want the open receipt, with its header, to be open again after I close and open the app, so that an interrupted evening goes on.
10. As the user, I want a header I filled in before typing any line to survive a restart too, so that nothing I typed is lost.
11. As the user, I want text left in the quick line to stay there when I start or close a receipt, so that I never lose a half-typed line.

The header

12. As the user, I want to set the date, wallet, shop, tags, people and event once for all lines, so that I do not repeat them.
13. As the user, I want an optional printed total, note and discount in the header, so that the paper's facts have a place.
14. As the user, I want the header fields to have the same suggestions and "Create …" as a cell, so that a new shop is made where I need it.
15. As the user, I want Tab and Shift+Tab to walk the header fields and go on into the grid, so that the header is filled without the mouse.
16. As the user, I want a header value the app cannot read to stay in its field, marked with the reason, and not be kept, so that nothing wrong is saved.
17. As the user, I want each header field saved as soon as I leave it, so that I never press Save.
18. As the user, I want the day-back and day-forward keys to move the open receipt's date, so that the keys act on the date I see.

Lines of a receipt

19. As the user, I want every line entered while a receipt is open to become its line, with the header's date, wallet, shop, tags, people and event, so that each line is complete by itself.
20. As the user, I want `$cash` on a line to replace the header's wallet for that line, so that one line can be paid elsewhere.
21. As the user, I want `^wedding` on a line to replace the header's event for that line, so that one thing can belong to another occasion.
22. As the user, I want `#` and `@` on a line to add to the header's tags and people, so that a line can say more.
23. As the user, I want `#-home-ag` and `@-wife` to drop the header's tag or person on one line, so that one line can say less.
24. As the user, I want a drop of something the header does not have marked as unreadable, so that a typo is not silently ignored.
25. As the user, I want a drop outside a receipt marked as unreadable, so that I learn that it only works on a receipt line.
26. As the user, I want `shop:` and `date:` refused on a receipt line with the reason, so that every line keeps the receipt's shop and date.
27. As the user, I want "Reads as" to say which values come from the receipt, so that I trust a short line.
28. As the user, I want suggestions after `#-` and `@-` to be only the header's tags and people, so that I pick what can be dropped.
29. As the user, I want each row to show its own full values, header's values included, so that I see what is stored.
30. As the user, I want lines to stay in the order I typed them, so that I can follow them down the paper.
31. As the user, I want to fix a line's cells as I do today, so that a receipt line is not a special case.
32. As the user, I want to change one line's wallet, tags, people or event in its cells without changing the others, so that an exception stays an exception.
33. As the user, I want a change of date or shop on one receipt line refused, with a pointer to the header, so that a receipt never has two shops.
34. As the user, I want an empty row added while a receipt is open to become its line, so that I can fill a line field by field.
35. As the user, I want the grid to look and work exactly as it does for single lines while a receipt is open, so that receipts do not break the spreadsheet feel.

Changing what the lines share

36. As the user, I want a new header wallet to change every line that had the old one and leave a line with its own wallet alone, so that my exceptions survive.
37. As the user, I want the same for the event, so that one rule holds.
38. As the user, I want a new header date or shop to change every line, so that they are always the same.
39. As the user, I want a tag or person I remove from the header to leave the lines, and one I add to reach every line, so that the header stays what the lines share.
40. As the user, I want a tag I typed on one line only to stay there when the header's tags change, so that my additions survive.
41. As the user, I want the lines to take the rate valid for their new date or wallet, so that my totals stay right.
42. As the user, I want a header change that one line cannot take, such as a day with no rate, refused as a whole with the reason, so that the lines never end up half changed.
43. As the user, I want to clear the shop, tags, people or event in the header, so that a wrong pick can be removed everywhere.

The total check

44. As the user, I want the foot of the slip to show the number of lines, the paid sum, the printed total and the difference, so that I see whether I missed a line.
45. As the user, I want it to change as I type and fix lines, so that I find the wrong line while the paper is in my hand.
46. As the user, I want it to say when the sums match, so that I can stop checking.
47. As the user, I want the difference shown with its direction ("5.00 missing", "5.00 too much"), so that I know whether to look for a line or a typo.
48. As the user, I want lines paid in another currency named and left out of the sum, so that the check never adds manat to dollars.
49. As the user, I want no difference shown when I typed no printed total, so that an optional field stays optional.

Discounts

50. As the user, I want to type `10%` in the header's discount, so that a percent on the whole receipt is one entry.
51. As the user, I want to type the paid total instead, so that I can copy the final number from the paper.
52. As the user, I want the discount spread over the lines by their share and the rounding leftover put on the largest line, so that the lines add up exactly to the paid total.
53. As the user, I want each discounted line to keep its price before discount, so that price history later knows both prices.
54. As the user, I want a line's earlier price before discount kept when a receipt discount comes on top, so that the first price on the paper is not lost.
55. As the user, I want to undo a spread discount right after it, so that a typo in the percent is harmless.
56. As the user, I want a discount with no lines, of zero, of 100 % or more, or not below the current sum refused with the reason, so that nonsense is never spread.
57. As the user, I want a line I add after the discount to keep its typed amount, so that the app changes nothing I did not ask for.
58. As the user, I want `was:25` on a line to store the price before discount, so that I record a reduced price as printed.
59. As the user, I want `300 -10%` to store 270 paid and 300 before discount, so that I do not work it out.
60. As the user, I want both to work on a single line too, so that a discount does not need a receipt.
61. As the user, I want "Reads as" to show the paid amount and the price before discount, so that I see the result before Enter.
62. As the user, I want `was:` not above the paid amount marked as unreadable, so that swapped numbers are caught.
63. As the user, I want `was:` in the More cell and a "Before discount" row in the details, so that I can fix or clear it later.
64. As the user, I want balances to use only the paid amount, so that a discount never changes what I have.

Continuing, taking out, adding in

65. As the user, I want to continue a saved receipt from any of its lines, so that I can add the line I forgot.
66. As the user, I want its lines in the grid and its header and total check on the slip when I continue it, so that I see it as I left it.
67. As the user, I want starting or continuing a receipt while another is open to close that one, so that only one is ever open.
68. As the user, I want to take a line out of a receipt, and have it keep its date, wallet, shop and everything else, so that a wrong grouping is easy to fix.
69. As the user, I want to add a single transaction to the open receipt, taking the receipt's date and shop and keeping its own wallet, event, people and tags, so that a line I typed too early finds its place.
70. As the user, I want an added transaction to come last in the receipt, so that its place is predictable.
71. As the user, I want both moves to be undone right after, so that they are safe to try.
72. As the user, I want a receipt whose last line is deleted or taken out to disappear, so that no empty receipts pile up.
73. As the user, I want undoing that delete to bring the receipt back with its header, so that undo is complete.
74. As the user, I want an open receipt to stay open with its header when I delete its only line, so that I can go on typing.

Seeing receipts

75. As the user, I want each receipt to be one row in its day card, with the shop, the number of lines and the paid sum, that folds open to its lines in the paper's order, so that I recognise a purchase and a long receipt does not bury the day.
76. As the user, I want the list's keys to stop on a receipt's row and Enter to fold it open or closed, so that I reach its lines without the mouse.
77. As the user, I want the details of a line to say which receipt it belongs to, with its number of lines and sum, so that I see the purchase around it.
78. As the user, I want this evening's closed receipts as small buttons above the grid, each with its shop, number of lines, sum and total check, so that I can look back over the evening and continue one.

Repeating and pasting

79. As the user, I want one key to repeat the last row with everything copied except the amount and the note, with the cursor in the amount, so that five kinds of juice take five amounts.
80. As the user, I want the repeated row to be a line of the open receipt when one is open, so that it lands where I am working.
81. As the user, I want the repeated row to be "not saved" until it has an amount, so that it follows the rule of an empty row.
82. As the user, I want to paste several lines and have every readable one become a row, so that a list from elsewhere is not retyped.
83. As the user, I want the unreadable pasted lines left in the quick line, one under the other, so that I can fix them where I type.
84. As the user, I want to know how many pasted lines were saved and how many are left, so that I do not have to count.
85. As the user, I want pasted lines kept in their order, so that they match the paper.
86. As the user, I want Enter to save the lines left in the quick line that are now readable, so that fixing one is enough to save it.

Tidying lists and wallets

87. As the user, I want merging two shops, events, people or tags to move receipts too, and its undo to put them back, so that a header never points at something gone.
88. As the user, I want a shop, event, person or tag that a receipt's header uses not to be deleted, with the reason, so that a header stays whole.
89. As the user, I want a wallet that a receipt's header uses not to be deleted or to change currency, so that the printed total keeps its meaning.

Everywhere

90. As the user, I want a receipt of twenty lines entered and closed without the mouse, so that the evening is fast.
91. As the user, I want every receipt action in the command palette, only when it can happen, so that I need not remember its key.
92. As the user, I want all of this to work offline, in light and in dark, so that receipts are like the rest of the app.
93. As the user, I want transactions from before this milestone to open unchanged, so that the update costs me nothing.

## Implementation Decisions

### Tables

- Three new local-only tables, exactly as the milestone lists them: `receipts`, `receipt_people` and `receipt_tags`. Each link row has its own id (ADR 0003).
- `transactions` gets `receipt_id`, `position` and `price_before_discount`, all optional.
- Indexes: `transactions.receipt_id`, and both columns of each new link table.
- No migration, as no stored row changes. The new tables and columns are added to the released list in the schema test when this ships.

### When a receipt is stored

- A row in `receipts` exists only while the receipt has lines, as the data model says. The first line creates the receipt, its links and the line in one write transaction.
- The device setting for the open receipt therefore holds one of two things: the id of a stored receipt, or the header typed so far for a receipt with no lines yet.
- When the only line of the open receipt is deleted or taken out, the row goes and its header moves back into the setting, so the receipt stays open. Undo brings the row back under its old id and makes the setting point to it again.
- If the setting names a receipt that no longer exists, no receipt is open.
- Closing clears the setting. A header with no lines is then gone.

### Database functions

One new module for the receipts entity, and changes to the transactions, wallets and named-lists modules. Every rule is checked inside the write transaction that does the write, with the existing integrity error.

**Receipts.**

- Queries: receipts by id, each with its people and tag ids, and the lines of a receipt by position. The month and batch queries also return each transaction's receipt, position and price before discount.
- **Add a line** takes a line draft and either a receipt id or a header. It gives the line the receipt's date and shop whatever the draft says, and the next position. The wallet, event, people and tags come from the draft, which the reader has already filled from the header.
- **Change the header** takes the changed fields and changes the receipt and its lines in one write transaction:
  - date and shop: every line
  - wallet and event: every line that still has the old header value
  - people and tags: one by one. What left the header leaves every line that has it; what came is added to every line that lacks it. Links that stay keep their rows.
  - a line whose date or wallet changed takes the rate valid then, by the same rule as a changed transaction
  - printed total and note: the header only
  - if any line cannot take the change, nothing changes and the reason is returned
- **Spread a discount** takes a percent or a paid total. It returns the lines as they were, for undo.
- **Take a line out** clears its receipt and position and changes nothing else. **Add a transaction in** is refused for one already in a receipt; it sets the receipt's date and shop, takes the rate again when the date changed, and puts it last. Each returns what its undo needs, including the receipt row and links when the receipt disappeared.

**Transactions.**

- Add and change accept a price before discount, given unsigned and stored with the sign of the amount, so a change of category kind flips both.
- The price before discount must be more than the amount. A change that breaks this is refused with the reason; it is not cleared silently.
- Change refuses a new date or shop on a receipt line: "The receipt sets the shop. Change it in the receipt's header."
- Delete removes the receipt with its last line. Restore puts the line back at its position, and the receipt with its links if the delete removed it. Restore is refused when the receipt has gone by other means or its date or shop has changed since.

**Wallets and lists.**

- Merging shops or events also moves receipts. Merging people or tags also moves the receipt links, and a header that had both keeps one link. Undo restores both.
- Deleting a shop, event, person or tag is refused while a receipt header uses it, also when no line does.
- Deleting a wallet, or changing its currency, is refused while a receipt header uses it.

### The discount

- The spread is a pure function in the feature's logic: line amounts and a percent or paid total in, new amounts and prices before discount out. The arithmetic is on whole minor units only.
- It works on the paid amounts as they are now, so a receipt discount comes on top of a line's own discount.
- It covers the money-out lines whose wallet has the header wallet's currency. Money-in lines and lines in another currency keep their amounts. A money-in line still counts in the paid sum.
- A percent gives the paid total first, rounded to whole minor units with a half going away from zero. From there both forms are the same.
- Each line's cut is its share of the discount, rounded down. The leftover goes on the largest line, the first of them when several are equal. The lines then add up exactly to the paid total, and no line reaches zero; when the leftover would take the largest line to zero, the spread is refused.
- A line's price before discount becomes its old amount, unless it already has one, which stays.
- Refused: no lines, 0 %, 100 % or more, a paid total of zero, and a paid total not below the current sum.
- The typed discount is not stored. The field empties after the spread, and the undo message says what was done ("10 % off 12 lines."). Typing another discount is another discount; to correct one, undo it first.

### The quick-line reader

The existing pure function grows. It stays the main pure seam and is changed test-first.

- In: also the open receipt's header, when one is open. Date, wallet, shop, event, people and tags then come from it, and their source is "receipt".
- `$` and `^` replace. `#` and `@` add. `#-name` and `@-name` drop; the name is one word with `_`, as everywhere.
- A drop needs an open receipt and a name its header has. Otherwise it is unreadable ("The receipt has no tag “work”.").
- `shop:` and `date:` are unreadable while a receipt is open ("The shop is set on the receipt.").
- `was:` takes one number in the wallet's currency, above the paid amount.
- `-10%` needs an amount on the line and makes the typed amount the price before discount. The paid amount is rounded as a receipt percent is. Decimals are allowed (`-12.5%`). It must be above 0 and below 100.
- A line has one discount, so `was:` with `-10%` is unreadable.
- The milestone 6 entries leave the list of later markers. `!refund`, `x` and `*` stay on it.
- While a drop is being typed, the name is reported with the header's own tags or people as its list, and no "Create …".
- Writing a transaction back as a quick line adds `was:`. A receipt line is written as the single line that would store the same fields, with its shop and date.

### Several lines

- The quick line can hold several lines. It looks as it does today with one line and grows with more, up to a limit after which it scrolls.
- Pasting text with a line break enters it at once: each line break is one line, blank lines are skipped, readable lines are saved in order, and the others stay. Pasting text without a line break only inserts it.
- Pasted lines are added after what is already in the quick line. One line being typed there is the start of the first pasted line. Lines left from an earlier entering are not: the pasted lines start on a new line after them. That holds for one left line too, until it is edited.
- Enter with several lines does the same for all of them. A line the database refuses stays too, like an unreadable one.
- The status line under the quick line says "9 saved, 1 left" and the reason of the first line left. "Reads as" and the suggestions are for the line with the cursor.
- An unknown **Item** makes a line unreadable, as today. Nothing is created by a paste.
- Up and Down choose a suggestion when there are any, and otherwise move between the lines.
- The unsent text in the device setting may now have line breaks.

### Repeating the last row

- It adds an unsaved row, as "empty row" does, already filled from the last row: the open receipt's last line, or else the last single row of the batch.
- Copied: item, category, wallet, people, tags, event, "to finish", and for a single row its date and shop. Not copied: the amount, the note, and the price before discount, which belongs to the amount.
- The cursor lands in the amount, being edited. Keeping an amount saves the row.
- The command is offered only when there is a row to repeat. Milestone 7 makes the cursor land in the quantity.

### The add pane

The look is variant D of the prototype (see Further Notes).

- **The slip.** While a receipt is open, its header stands on a paper slip at the left of pane 2, about 250 px wide, with the grid to its right. It takes the place of the "Date for all", wallet and "This batch" cards. The add pane's own date and wallet are kept and come back on closing.
- From top to bottom the slip holds: Shop (large, centred), Date, Wallet, Tags, People, Event, Note, a dashed line, then the total check, and "Close receipt" with its key at the bottom.
- **The total check** is the number of lines with the paid sum in the header wallet's currency, the Discount field, the Printed total field, and one large box: "matches", "25.00 missing", "5.00 too much" or "no printed total". Lines in another currency are counted and named as left out ("1 in USD, not counted").
- **Header editors** are the cell editors the grid and the details already use. Tags, People and Event are written with their markers (`#home-ag`, `@wife`, `^Ramadan_2026`). Shop is a plain name with no `shop:`, since the field takes nothing else. In a header field, Enter keeps the value and goes to the next field, as Tab does; on the last field it stays. After the slip, Tab goes on to the grid.
- **The grid is the existing batch grid**, with all its columns, cells, keys and its "Stored" column. It is not redrawn for receipts. In the narrower space beside the slip it scrolls sideways, and a selected cell scrolls into view.
- While a receipt is open the grid shows that receipt's lines only, all of them, read from the database, also after a restart or when continuing an old one. This is the one case where the grid shows older transactions. With no receipt open it shows the batch's single rows, as today.
- **Closed receipts of this batch** are small buttons between the cards and the grid while no receipt is open: shop, number of lines, paid sum and total check. A button continues its receipt. They are Tab stops of pane 2. A line of a closed receipt is fixed by continuing it or in the details pane.
- Clearing the batch clears the single rows and these buttons, and leaves the open receipt.
- **The quick line** keeps the whole width of the add pane, under both the slip and the grid, with "Reads as" beside it.
- The More cell reads and shows `was:`. On a receipt line it does not show `date:` or `shop:`, and refuses them.
- The list on the left follows the open receipt's date.
- At phone width the slip stands above the grid.

### The list and the details

- **A receipt is one row in its day card**, at the place of its earliest line. It shows a receipt icon in an outlined square where a transaction has its category icon, the shop (or "Receipt"), a small arrow with the number of lines ("8 lines", or "8 lines, open" for the open receipt), and the paid sum in the currency of the day's total.
- **It folds.** Unfolded, its lines stand below it by position, indented along a dashed line, each looking as any other row. The open receipt starts unfolded and every other one folded. What the user folds stays so until the app closes; it is not stored.
- **By keyboard** the receipt's row is a stop of the list like a transaction. Up, Down, `j` and `k` go over it and over the lines that show; the lines of a folded receipt are skipped. Enter, or a click, folds or unfolds it and stays on it. Enter on a line still moves into its details.
- With the keyboard on a receipt's row no transaction is chosen, so the right side shows the add pane. `prefix d` does nothing there, as a receipt is not deleted at once.
- A receipt unfolds by itself when one of its lines has to be seen: a line just entered, selected in the grid, or brought back by undo.
- With one wallet chosen, a receipt shows, counts and adds up only the lines of that wallet. Without any it does not show.
- The details pane gets two rows. "Before discount" can be edited and cleared. "Receipt" cannot be edited; it shows the shop, the number of lines and the sum, or "none".
- The details pane of a receipt line has a "Continue receipt" button.

### Keys and commands

Under ADR 0005 starting and closing need the prefix, and what is repeated while typing may use Alt.

| Key | Where | Does |
|---|---|---|
| `prefix r` | Transactions | starts a receipt and moves to its shop field; closes the open one and leaves the keyboard where it is |
| `Alt+A` | Transactions, also while typing | repeats the last row ("again") |
| Enter | a receipt's row in the list | folds or unfolds it |
| palette only | a receipt's row has the keyboard, or a receipt line is chosen in the list or the grid | continue the receipt |
| palette only | a receipt line is chosen in the list or the grid | take it out of the receipt |
| palette only | a receipt is open, and a saved transaction in no receipt is chosen | add it to the open receipt |

- `prefix r` with a transaction's details open first returns to the add pane, as `prefix 3` does.
- When closing removes the header field that has the keyboard, the keyboard goes to the add pane's date field.
- Getting from the header to the quick line is `prefix 3`. No plain key crosses.
- `Alt+[` and `Alt+]` step the open receipt's date, by the rules of a header change.

### Where the code lives

- Everything on the page stays in the transactions feature: a receipt is a way of entering transactions and has no page of its own. The discount spread, the header rules for a line, the total check and the grouping in a day card are pure functions there.
- The SQL is in one new receipts module in the database layer. Code it shares with the transactions module stays inside that layer.

## Testing Decisions

A good test checks what the user or the next milestone can rely on: after this header change, these lines have this wallet; given this line and this header, this draft. It does not check which SQL ran, how components are split, or that a function was called.

The seams are the three that milestones 4 and 5 use, plus the usual end-to-end test. No new seam.

1. **Database functions on real SQLite (main seam).** Prior art: the transactions, people and shops tests on the in-memory test database. Covered:
   - the first line creates the receipt; the next ones get rising positions; each line stores its own date, wallet, shop, event, people and tags
   - every header field: which lines change and which do not, with a line that has its own wallet, its own event, an added tag and a dropped tag; the rate taken again; the whole change refused when one line has no rate
   - the discount written to the lines and undone
   - take out, add in and their undo; refused for a transaction already in a receipt
   - the last line deleted, taken out and restored, with the receipt and its links; a refused restore
   - the open receipt setting in both forms, and when its receipt has gone
   - price before discount: the sign, a flip with the category kind, refused when not above the amount
   - merging a shop, event, person and tag that a header uses, and the undo; deletes refused because of a header; wallet delete and currency change refused
2. **Pure functions.** Prior art: the quick-line reader, cell value, day cards and grid rows tests.
   - **The discount spread, test-first:** by percent and by paid total; the sum exact for many made-up receipts; the leftover on the largest line; equal largest lines; a line already discounted; a money-in line; another currency; tiny amounts; each refusal
   - **The reader, test-first:** each marker with and without a header; drops, known and unknown; `shop:` and `date:` refused; `was:` and `-10%` alone, together, without an amount and out of range; the sources; write-back read again to the same fields
   - splitting several lines into saved and left
   - the total check, the rows of a day card with folded and unfolded receipts, and the filled row for repeating
3. **The Transactions page, rendered with the database functions replaced.** Prior art: the Transactions page tests, with the commands and the shortcut listener mounted. Covered:
   - start, fill the header by keyboard, type lines, close; the keyboard's place after each
   - "Reads as" with values from the receipt
   - the total check while lines change, and closing while it differs
   - the grid with the open receipt's lines only, and the closed receipts as buttons after closing
   - a refused header value staying in its field
   - paste of ten lines with one unreadable: nine rows, one line left
   - repeat the last row
   - continue, take out and add in from the palette, offered only when they can happen
4. **One end-to-end test, offline and by keyboard only.** Prior art: the milestone 4 and 5 flows. Start a receipt, enter lines with one on another wallet and one with `#-home-ag`, type the printed total, restart the browser and find the receipt still open, change the header's wallet, spread a discount, close, and see the right wallet balances.

Stories: the slip (empty, filled, refused value) with its total check (no printed total, matching, missing, too much, another currency), a closed receipt's button, and new cases for the batch grid, day card, "Reads as", details pane and quick line with several lines.

## Out of Scope

- Quantity, unit and price per unit on a line, and the cursor in the quantity after repeating (milestone 7).
- `!refund` on a line (milestone 8). The example line with it stays unreadable until then.
- Transfers and debts, and refusing them on a receipt (milestones 8 and 9).
- Scanning, receipt photos and the "same shop, date and total" warning (milestone 12).
- Searching for receipts (milestone 10), and a page that lists receipts.
- A receipt paid from two wallets. The user transfers first.
- Deleting a whole receipt at once. It goes with its last line.
- Moving a line to another place in the receipt, or straight from one receipt to another.
- Storing the typed discount, or applying it to lines added later.
- A total for the whole evening.

## Further Notes

**Choices the planning documents leave open**, accepted by the user on 2026-12-22:

1. The test seams: the three existing ones and one end-to-end test, no new seam.
2. `prefix r` starts and closes; `Alt+A` repeats the last row; continue, take out and add in are in the palette only.
3. A receipt discount works on the paid amounts now, once. Correcting it means undo first. Not chosen: working from the prices before discount, where a second percent replaces the first but also wipes a line's own discount.
4. Pasting several lines saves the readable ones at once, not after Enter.
5. The header's Shop field takes a plain name; Tags, People and Event keep their markers.
6. In a day card a receipt is one row with the shop and sum that folds open to its lines. Changed on 2026-12-22 from lines that always show under a heading, after the user saw variant B. The user also accepted how it folds: the open receipt unfolded and the others folded, Enter to fold, the add pane beside a receipt's row, unfolding by itself when a line has to be seen, and only the chosen wallet's lines.
7. The look comes from a prototype. The user chose **variant D, "Slip + original grid"**, on 2026-12-22, with the day card of variant B.

**The prototype** is on the branch `prototype/receipts` (worktree `money-tale-prototype-receipts`): run `pnpm prototype:receipts` there and open `/prototype-receipts?variant=D`. Variant B had the slip with a redrawn grid; the user wanted the original grid back. E (the slip in the place of the day list), A (a form on top) and C (the header inside the grid) were not chosen. Its code is not to be copied: it has no tests or storage, its reader is rough, and it does not show `was:` in the grid.

**Decided while writing, not asked one by one:**

- A header with no lines lives in the device setting, so the rule "a receipt exists only while it has lines" holds.
- A drop of a tag the header does not have is unreadable, not a warning.
- Only one receipt is open at a time.
- `was:` and `-10%` work on single lines too, as the feature scope says.
- Header changes of tags and people go tag by tag, as the planning prototype did: a tag added to the header also reaches a line that had dropped another one.

**Settled at the start of the build**, not asked, after reading the code:

- The first line writes the receipt and the open-receipt setting in one write transaction and reads the setting inside it, so two quick lines never make two receipts.
- The in-memory test database rolls back a failed write transaction, so that "nothing changes when refused" is really tested.
- A field of the slip keeps its value when it is left in any way, also by a click elsewhere. The grid's cells stay as they are.
- "Not saved" rows of a receipt are discarded when it closes, as Clear discards them today. Clear leaves the open receipt with its not saved rows. Single "not saved" rows are hidden while a receipt is open and are there again after closing.
- "Reads as" says "typed" for tags or people as soon as the line adds or drops one, and "receipt" when they all come from the header.
- A header wallet in another currency is allowed, by the rule a changed transaction has today: the amounts and the printed total keep their numbers, and the lines take the new wallet's rate.
- Undo of a discount or of an add-in is refused with a reason when a line it would put back has changed or gone since.
- The Lists page hides Delete when a transaction or a receipt header uses the entry, and the pane says why. The number of uses on screen still counts transactions only.

**When this ships:** tick the boxes in `docs/milestones/06-receipts.md` and check its common list in `docs/milestones/README.md`. In the feature scope, "The entering place" says the header fields "have no shorthand"; add that tags, people and event are written there with their markers. It also says the arrows move "across receipts" and speaks of the receipt's footer; change both to the slip and to the grid showing one receipt at a time, and say that a receipt is a folding row in its day card. The architecture document's line about the transactions feature gets receipts.
