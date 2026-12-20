# Entering single lines

Status: ready-for-agent

Milestone: `docs/milestones/04-entering-single-lines.md`. Product rules: the sections "The parts of a transaction", "The entering place", "Quick line" and "Items, products and quantity" of `docs/planning/feature-scope.md`. Tables: `docs/planning/data-model.md`. Words in **bold** are defined in `GLOSSARY.md`.

## Problem Statement

Money Tale has wallets, rates and categories, but I still cannot record a single taxi. Every evening I have a day's worth of spending and income to put down: a taxi, some bread, a salary, a few things I paid without a receipt. In MoneyLover each one is a form with a date picker, a wallet picker, a category picker, a note field and a Save button, all by mouse. Typing twenty of them takes far too long, and the details I care about end up crammed into the note.

I want to type one short line per transaction, see at once how the app reads it, and move on. I want to fix a mistake without reaching for the mouse, never press Save, and never lose what I typed when I close the app. When I catch up on earlier days, the date must stay where I put it. And I want to see the transactions I already have as a readable list, by day, the way I am used to.

## Solution

The Transactions page has two parts, side by side.

**On the left, the list.** The transactions of one month, grouped in day cards: the day number, weekday, month and year, the day's total, and one row per transaction with its category icon, its item (or its category when it has none), a line with the category, note and wallet, and the amount coloured by direction. Above the cards are a wallet select with the balance, month tabs, and the month's inflow, outflow and net. I move through it with the keyboard.

**On the right, one working pane.** It is either the **add pane** or the **details pane**.

- The add pane is where I type. At the top I set "Date for all" and "Wallet, unless changed on a line". Below is a grid, the **batch**: one row per line I entered since I last cleared it. At the bottom is the **Quick line**. I type `potato 11.64` or `/taxi 20+15+20` and press Enter. The line is saved at once, becomes a row in the grid, and lands in its day card on the left. Next to the quick line, a "Reads as" box shows each field as the app reads it and where the value came from; a piece the app cannot read is marked in red with the reason, and Enter saves nothing until it is fixed. While I type a name, suggestions show; a new item is made only when I choose "Create …". I can move into the grid and fix any cell, as in a spreadsheet.
- The details pane shows one transaction from the list as a dense table of field, value and what is stored, with the transaction written back as a quick line. I can edit any field by keyboard.

The app opens on the add pane with the cursor in the quick line, on the day and wallet I last worked with, and any text I left in the quick line is still there. A new **Items** page lets me rename, nest, merge and delete items. Deletes happen at once and can be undone.

Everything works by keyboard and with no connection.

## User Stories

Opening the app

1. As the user, I want the app to open on the Transactions page with the cursor in the quick line, so that I can start typing at once.
2. As the user, I want the add pane to open on the day I last worked on, so that catching up continues where I stopped.
3. As the user, I want the add pane to open on the wallet I last used, so that I do not choose it again every evening.
4. As the user, I want the text I left in the quick line to be there after I close and open the app, so that nothing I typed is lost.
5. As the user, I want the list to show the month of the day I am working on, scrolled to that day, so that I see that day's entries at once.

The list

6. As the user, I want the transactions of a month grouped in day cards, newest day first, so that I read my money the way I lived it.
7. As the user, I want each day card to show the day number, weekday, month, year and the day's total, so that I see how a day went at a glance.
8. As the user, I want "Today" and "Yesterday" instead of the weekday for those two days, so that recent days are easy to find.
9. As the user, I want each row to show the category icon, the item or else the category, and a smaller line with the category, note and wallet, so that I recognise a transaction without opening it.
10. As the user, I want the amount in red for money out and green for money in, so that the direction is clear.
11. As the user, I want a "to finish" mark on rows that still need something, so that I see what to come back to.
12. As the user, I want a row with no category to show "No category" with an empty icon, so that it stands out.
13. As the user, I want transactions within a day in the order I entered them, so that the list matches my evening.
14. As the user, I want to choose one wallet or all wallets above the list, so that I can look at one wallet alone.
15. As the user, I want to see the balance of the chosen wallet, or the total of all wallets in the main currency, so that I know where I stand.
16. As the user, I want each wallet's balance in the wallet select, so that I see every balance without leaving the page.
17. As the user, I want month tabs for this month, last month and the month before, and keys to step further, so that I can look back.
18. As the user, I want the month's inflow, outflow and net above the cards, so that I see the month's result.
19. As the user, I want to move through the transactions with the arrows or `j` and `k`, across day cards, so that I never need the mouse.
20. As the user, I want the chosen transaction to show in the pane while I move through the list, so that I can read details as I go.
21. As the user, I want to delete the chosen transaction with one key, without a confirm dialog, so that removing a mistake is quick.
22. As the user, I want to undo a delete right away, so that a wrong key costs nothing.
23. As the user, I want the list to show only the list at phone width, with the pane opening full screen when I choose a row, so that I can read my data on the phone.

The add pane

24. As the user, I want "Date for all" at the top of the add pane, so that every line I type goes on that day.
25. As the user, I want to step the date a day back or forward with a key, so that catching up on several days is fast.
26. As the user, I want the date to stay where I set it, also after a restart, and never jump back to today by itself, so that catching up is not undone.
27. As the user, I want "Wallet, unless changed on a line" at the top with its balance, so that I see where the money goes and how much is left.
28. As the user, I want to see how many lines this batch has and how much went out, so that I can check against what I remember.
29. As the user, I want each entered line to become a row in the batch grid, so that I can look over what I typed this evening.
30. As the user, I want each entered line to appear at once in its day card on the left, highlighted, so that I see it landed.
31. As the user, I want changing the date not to clear the batch, so that one evening of catching up stays in one place.
32. As the user, I want to clear the batch with a key, so that I can start a fresh one; the transactions stay saved.
33. As the user, I want the batch to start empty and never show older transactions of the day, so that it stays an add form.
34. As the user, I want example lines shown while the batch is empty and nothing is suggested, so that I remember the shorthand.

The quick line

35. As the user, I want to type one line per transaction and press Enter, so that entering is as fast as typing.
36. As the user, I want bare text to be the item, so that `potato 11.64` needs no marker.
37. As the user, I want `/` to pick a category, so that `/taxi 20` works without an item.
38. As the user, I want `$` to pick the wallet for this line only, so that one line can go elsewhere without changing the wallet at the top.
39. As the user, I want a bare number to be the amount, with `.` or `,` as the decimal mark, so that I type it as I think it.
40. As the user, I want to type a sum such as `20+15+20` and have only the total stored, so that I add up in the line.
41. As the user, I want a lone `?` to mark the line "to finish", so that I can flag a guessed amount.
42. As the user, I want `;` to start a note that runs to the end of the line, so that free text never mixes with fields.
43. As the user, I want `date:12-18` or `date:2026-12-18` to put one line on another day, so that a forgotten line does not need the date changed.
44. As the user, I want `date:12-18` to mean the latest 18 December that is not after today, so that early in January I still reach last December.
45. As the user, I want a line dated away from the date at the top to be saved on its own day with a message naming that day, so that I am not surprised.
46. As the user, I want pieces in any order, with the note last, so that I type in the order I remember.
47. As the user, I want a name to run until the next marker or number, so that `labneh cheese 32` needs no quotes.
48. As the user, I want the longest known name to win and the rest to be read as the item, so that `/fruits & veggies kiwi 14` reads right.
49. As the user, I want the item to fill the category I used with it last time, so that I type `/` only when it differs.
50. As the user, I want a line with no category saved anyway, marked "to finish" and counted as money out, so that a quick note to myself is never refused.
51. As the user, I want the amount to be the only thing a line needs, so that `20` alone is enough.
52. As the user, I want the category's kind to give the direction, so that I never type a minus sign.
53. As the user, I want a "Reads as" box beside the quick line showing item, amount, category, wallet, date, note and "to finish", so that I see how my line will be saved before I press Enter.
54. As the user, I want each value in it to say where it came from (typed, last used with the item, set at the top), so that a filled-in category is never a surprise.
55. As the user, I want a piece the app cannot read to be marked with the reason, so that I know what to fix.
56. As the user, I want Enter to save nothing while a piece cannot be read, so that a half-read line never becomes wrong data.
57. As the user, I want unknown text never pushed into the note, so that nothing is guessed.
58. As the user, I want markers of later milestones, such as `@wife` or `x2`, shown as pieces the app cannot read yet with the milestone that adds them, so that I know why.
59. As the user, I want Esc to clear the quick line, so that I can start over.

Suggestions

60. As the user, I want suggestions while I type an item, category or wallet name, so that I avoid spelling variants.
61. As the user, I want Up and Down to choose a suggestion and Tab or Enter to take it, so that picking is by keyboard.
62. As the user, I want Enter on a suggestion that already equals what I typed to take it and enter the line in one press, so that a known item costs no extra key.
63. As the user, I want "Create …" offered for an unknown item, so that the item list grows as I type.
64. As the user, I want Enter never to take "Create …" unless I moved onto it, so that a typo does not become an item.
65. As the user, I want Tab to take "Create …" directly, so that a new item is one key away on purpose.
66. As the user, I want categories only picked, never created from the line, so that the category list stays short.
67. As the user, I want archived categories and wallets left out of the suggestions, so that I do not pick what I retired.
68. As the user, I want parent categories in the suggestions, so that I can put a transaction on a group.

The batch grid

69. As the user, I want Up from an empty quick line to select the last row, so that fixing a line I just typed is one key away.
70. As the user, I want to move between cells with the arrows or `h` `j` `k` `l`, so that the grid works like a spreadsheet.
71. As the user, I want Enter or `i` to start editing a cell, so that letters never change a cell by accident.
72. As the user, I want a digit or Backspace to clear the cell and start a retype, so that changing an amount is quick.
73. As the user, I want Enter to keep my change and select the same field one row down, so that I can fix a column quickly.
74. As the user, I want Tab to keep my change and select the next field, so that I can fix a row quickly.
75. As the user, I want Esc to cancel an edit, and Esc again to go back to the quick line, so that I can always get out.
76. As the user, I want Enter in the last row to go back to the quick line, so that I can keep typing.
77. As the user, I want the same suggestions and "Create …" in a cell as in the quick line, so that fixing works like typing.
78. As the user, I want a value the app cannot read to stay in the cell, marked with the reason, and not be kept, so that I see what is wrong and nothing wrong is saved.
79. As the user, I want each row to show what is stored: the signed amount with its currency, and the marks "to finish" or "not kept", so that I trust what was saved.
80. As the user, I want the "More" cell to hold `?` and `date:`, written as in the quick line, so that rare fields do not need a column each.
81. As the user, I want to add an empty row and fill it field by field, so that I can enter a line without the shorthand.
82. As the user, I want an empty row to show "not saved" until it has an amount, and then be saved, so that half a row never becomes data.
83. As the user, I want choosing a grid row to highlight the same transaction in the list, so that I see where it lives.
84. As the user, I want to delete a row with one key and undo it with one key, so that mistakes cost nothing.
85. As the user, I want a delete in the grid or in the list to remove the transaction from both, and the undo to bring it back in both, so that the two never disagree.
86. As the user, I want every change to a cell saved when I keep it, so that I never press Save.

The details pane

87. As the user, I want the details of the chosen transaction as a table of field, value and what is stored, so that I see exactly what the app keeps.
88. As the user, I want the transaction's date and wallet and its signed amount in the pane's title line, so that I know which one I am looking at.
89. As the user, I want the transaction written back as a quick line, so that I learn the shorthand from my own data.
90. As the user, I want to move between fields with the arrows or `j` and `k`, and Enter to edit one, so that I fix an older transaction by keyboard.
91. As the user, I want the same editors and suggestions in a field as in a grid cell, so that there is one way to fix things.
92. As the user, I want Enter on "to finish" to switch it, so that marking and unmarking is one key.
93. As the user, I want Esc to go back to the add pane, so that I return to typing.
94. As the user, I want to delete from the details pane with undo, so that I can remove what I am looking at.

Money rules

95. As the user, I want an expense category to lower the wallet's balance and an income category to raise it, so that balances are right.
96. As the user, I want a line with no category to count as money out until it gets one, so that balances never look better than they are.
97. As the user, I want changing a transaction's category to the other kind to flip its direction, so that the stored sign always matches the category.
98. As the user, I want clearing a transaction's category to mark it "to finish" and make it money out, so that the rule for no category holds.
99. As the user, I want "to finish" cleared only once a transaction has a category, so that an unfinished line cannot hide.
100. As the user, I want a transaction in a wallet of another currency to keep the rate valid on its date, so that my totals use the rate I really got.
101. As the user, I want a later change to that rate to leave old transactions as they are, so that the past does not move.
102. As the user, I want a line in a wallet whose currency has no rate on that date to be refused with the reason, so that nothing is saved without a rate.
103. As the user, I want a transaction moved to another wallet or another date to take the rate valid then, so that the rate always fits the wallet and the day.
104. As the user, I want the main currency locked once any transaction exists, so that stored rates keep their meaning.
105. As the user, I want a wallet's currency locked once it has a transaction, so that its amounts keep their meaning.
106. As the user, I want every wallet balance, on every page, to include its transactions, so that the Wallets page and the Transactions page agree.
107. As the user, I want archiving a wallet to need its real balance at zero, so that I never hide money.
108. As the user, I want a wallet or category with transactions to be impossible to delete, with the reason, so that history is never broken.
109. As the user, I want merging two categories to move every transaction to the kept one, and its undo to move exactly those back, so that a merge is safe to try.
110. As the user, I want a category's kind locked while it or its children have transactions, so that no stored sign is contradicted.

Items

111. As the user, I want an Items page, reached with `i`, listing my items, so that I can tidy the list that grows as I type.
112. As the user, I want to rename an item, so that a spelling I regret is fixed everywhere.
113. As the user, I want an item name used once, whatever the letter case, so that there are no near-duplicates.
114. As the user, I want to put an item under one parent item, one level only, so that Labneh cheese sits under Cheese.
115. As the user, I want to merge one item into another and have every transaction move to the kept one, so that duplicates disappear without losing history.
116. As the user, I want an item with child items not to be merged into another, with the reason, so that the tree never breaks.
117. As the user, I want to delete an item only when no transaction uses it and it has no children, so that history is never broken.
118. As the user, I want to undo a merge or a delete right after it, so that tidying is safe.
119. As the user, I want the Items page to work by keyboard and offline like the Categories page, so that the app feels the same everywhere.

## Implementation Decisions

### Screen

The look was chosen from a prototype on the branch `prototype/entering-single-lines` (worktree `money-tale-prototype-entering`): run `pnpm dev` there and open `/prototype-entering?variant=B` for the add pane and `?variant=C` for the details pane. The choice, made by the user on 2026-12-21: **the day-card list on the left (the same in every variant), the add pane of variant B ("Reads as"), and the details pane of variant C (field, value, stored as).** The prototype shows the layout and the key flow only. Its code is not to be copied: it has no tests or storage, and its quick-line reader is rough. The first prototype on the same branch, which made the list itself a grid, was rejected: the grid is only the add form.

The Transactions page at `/` (shortcut `t`) replaces today's placeholder. It is a list column and a pane, like the Wallets and Categories pages.

**The list (left).**

- Top: a wallet select, "All wallets" or one active wallet, each option with its balance. Under it the balance of the choice: one wallet in its own currency; all wallets as the total in the main currency, worked out as the Wallets page does (today's rates, with the existing message for currencies that have no rate). An "Add" button with `n`.
- Month tabs: the month before last, last month and this month. `[` and `]` step a month back or forward, beyond the tabs too. There is no "Future" tab and no search (milestone 10).
- An inflow, outflow and net card for the month. With one wallet chosen it is in that wallet's currency. With all wallets it is in the main currency, each transaction converted with its own stored rate.
- Day cards, newest day first: the day number, "Today", "Yesterday" or the weekday, month and year, and the day's total in the same currency as the card above. Rows within a day are in entering order (`created_at`).
- A row: the category icon (an empty dashed square when there is no category), the title (the item, else the category, else "No category"), a smaller line with the category (when the title is the item), the note, and the wallet when all wallets are shown or it differs from the chosen one. The amount on the right, red when money out and green when money in, with a "to finish" mark under it.
- Only transactions of the chosen wallet are listed when one wallet is chosen.

**The pane (right)** shows the add pane or the details pane.

- The page opens on the add pane with the cursor in the quick line. Choosing a transaction in the list shows its details; `n`, or Esc in the details, goes back to the add pane.

**The add pane (variant B).**

- Top row of three cards:
  - "Date for all": the day as a heading ("Friday 18 December") with back and forward buttons and a date field. Alt+`[` and Alt+`]` step a day from anywhere on the page, including the quick line.
  - "Wallet, unless changed on a line": a select of active wallets and the chosen wallet's balance.
  - "This batch": the number of lines and the total out, in the chosen wallet's currency.
- The batch grid: columns Item, Amount, Category, Wallet, Note, More, and what is stored. A short empty message when the batch is empty. Clear with Alt+C (the key is shown beside it).
- Bottom: the quick line, with the help text "Esc on an empty line goes to the list · ↑ the last row". Above the quick line, suggestions as a list in place, or, when there are none and the line is empty, four example lines with what they show. Beside it the "Reads as" box: Item, Amount, Category, Wallet, Date, Note and To finish, each with where it came from ("typed", "last with Potato", "set at the top"), and under it each piece that cannot be read, in red with its reason. A line under the quick line says why Enter saved nothing when it was pressed.
- On this page at laptop width the undo message sits at the bottom of the list column, so it never covers the quick line.

**The details pane (variant C).**

- A title line: "Transaction", its date and wallet, and the signed amount with currency on the right.
- A table with the columns Field, Value and Stored as, one row per field: Item, Category, Amount, Wallet, Date, Note, To finish. "Stored as" shows what is kept in the user's words: the kind of the category, the signed amount with its currency, the currency and rate, the date, "to finish" yes or no. It shows no ids.
- Under it, "As a quick line": the transaction written in the shorthand.
- A key hint line.

**Phone width.** Only the list shows. Choosing a row or pressing "Add" opens the pane full screen with a Back button. Entering is made good on the laptop only, as the milestones README says.

### The batch

- The batch is interface state, never stored: the ids of the transactions entered in the add pane since it was last cleared or the app was started, in entering order. Changing the date does not clear it.
- It never shows older transactions of the date. Older transactions are fixed in the details pane.
- Each entered line is saved at once, added to the batch, and shown in its day card on the left, highlighted. While adding, the list follows the add pane's date: it shows that month and scrolls to that day.
- A line entered with `date:` on another day is saved there and stays in the batch. A message names the day.
- "Empty row" (a palette command with a key, chosen when built) adds a row that exists only on screen, marked "not saved", until it has an amount; then it is saved and becomes a normal batch row. It is lost if the app is closed before that.
- Choosing a grid row highlights the same transaction in the list. A transaction deleted anywhere leaves the batch and the list; its undo puts it back in both, at its old place in the batch.

### Device settings

Three new keys in the existing `settings` table, no new table: the unsent quick-line text (saved on every change, cleared when a line is entered or the text is cleared), the add pane's date, and the add pane's wallet. A remembered wallet that was archived or deleted falls back to the first active wallet. With no remembered date the add pane opens on today.

### Tables

- Two new local-only tables, with exactly the columns of the milestone:
  - `transactions`: `date`, `wallet_id`, `amount`, `rate`, `category_id`, `item_id`, `note`, `to_finish`, `created_at`, `updated_at`.
  - `items`: `name`, `parent_id`, `created_at`, `updated_at`.
- Both are added to the released list in the schema test when this ships.
- No migration: no stored row changes.
- Indexes on `transactions`: `date`, `wallet_id`, `category_id`, `item_id`.

### The quick-line reader

One pure function in the transactions feature. It is the main new seam and is written test-first.

- In: the typed text; the active categories, active wallets and all items; the add pane's date and wallet; today's date.
- Out: the pieces in order, each with its start and end in the text, its kind (item, category, wallet, amount, to finish, note, date, or unreadable), what it is read as, and for an unreadable piece the reason. When nothing is unreadable and there is an amount: the draft transaction (date, wallet, amount in minor units of that wallet's currency, category, item, note, "to finish") and where each value came from. Otherwise the reason Enter cannot save ("Add an amount").
- It also reports the name piece being typed at the end of the text, if any, for the suggestions.
- Rules it keeps, from the feature scope:
  - bare text is the item
  - `/` is a category and `$` a wallet, with the longest known name winning and the rest read as the item
  - a bare number or a sum is the amount, with `.` or `,` as the decimal mark, no thousands separator, and at most as many decimals as the wallet's currency has
  - a second amount is unreadable
  - a lone `?` is "to finish"
  - `;` is the note to the end
  - `date:` takes `MM-DD` (the latest such day not after today) or `YYYY-MM-DD`
- Names are compared without regard to letter case, as everywhere in the app.
- An unknown item is an unreadable piece ("No item … Pick one, or choose Create …") until it is created. An unknown category says categories are added on the Categories page.
- Markers of later milestones are unreadable pieces with the milestone that adds them:
  - `@`, `#`, `^` and `shop:`: milestone 5
  - `x` before a number, `*`: milestone 7
  - `was:`, a `-10%` discount: milestone 6
  - `!refund`, `>`, `period:`, `orig:`, `rate:`, `fee:`: milestone 8
  - an unknown `name:`: "not a field"
- The category is the typed one, else the one last used with the item. The wallet is the typed one, else the add pane's. The date is the typed one, else the add pane's.
- With no category the draft is "to finish".
- The amount is parsed with the existing shared money parsing, part by part, so a sum never goes through floating point.
- It does not choose the sign or the rate. Saving does.

### Database functions

Two new modules, one per entity, and changes to three existing ones. Each function checks its rules inside the same write transaction as the write, with the existing integrity error. The pages offer only what is allowed, but the rules live here.

**Transactions.**

- Queries:
  - the transactions of a month, of one wallet or all
  - the transactions with given ids (the batch)
  - the category last used with each item: the newest transaction by `created_at` with that item and a category
- **Add** takes a draft (date, wallet, unsigned amount, category or none, item or none, note, "to finish") and returns the new row.
  - It refuses a missing date, wallet or amount, an archived or missing wallet, an archived or missing category, and a missing item.
  - It signs the amount: plus for an income category, minus for an expense category or none.
  - It copies the rate valid on the date for the wallet's currency, or `1` when the wallet is in the main currency. It refuses with "No USD rate on 18 Dec" when there is none.
  - With no category it sets "to finish".
- **Change** takes the id and the changed fields, and keeps the same rules.
  - A new category of the other kind flips the sign. Clearing the category sets "to finish" and makes the amount minus.
  - "To finish" can be cleared only with a category.
  - A new wallet or a new date takes the rate valid then, also when only the date changed. The typed number stays as it was.
  - An amount cannot be cleared on a saved transaction.
  - An existing transaction may keep an archived wallet or category it already has; only a new choice must be active.
- **Delete** returns the row. **Restore** puts the same row back with its id and times. It refuses, with a message, when its wallet, category or item is gone. It also refuses when its wallet or category has been archived since.

**Items.**

- Query: every item with its parent.
- **Add** (from "Create …") and **Save** (rename and parent).
  - Names are trimmed, not empty, and used once in the whole table ignoring case, with the existing uniqueness check.
  - The parent must exist and be top-level. An item with children cannot get a parent, and an item cannot be its own parent.
- **Merge** takes the item to remove and the one to keep.
  - They must differ, and the removed one must have no children.
  - Every transaction moves to the kept item.
  - It returns the removed row and the ids of the moved transactions. **Undo** puts the row back and moves exactly those transactions back. It is refused when the name is used again or the parent is gone.
- **Delete** refuses an item that a transaction uses or that has children. It returns the row; **Restore** puts it back.

**Wallets.**

- The wallets query works out each balance as the opening balance plus the sum of its transactions' amounts.
- Archive refuses a wallet whose real balance is not zero.
- Delete refuses a wallet with transactions.
- Save refuses a change of currency when the wallet has a transaction.

**Data settings.** Setting the main currency refuses a change once any transaction exists. The existing check about rates stays.

**Categories.**

- Merge moves every transaction of the removed category to the kept one and returns their ids. Undo moves exactly those back. The kind is the same, so no sign changes.
- Delete refuses a category with transactions.
- Changing the kind of a top-level category refuses when it or any child has transactions.
- Archiving is allowed with transactions: the category leaves the pickers and stays on its transactions.

### Where the code lives

- The **transactions** feature holds the page: the list, the add pane with its batch grid and quick line, the details pane, the reader and the grid movement as pure functions, the list's day grouping and totals as pure functions, small stores for interface state (the chosen transaction, the batch, the grid selection), and its commands.
- The suggestion list and the cell editors are used by the quick line, the grid and the details pane, all inside this feature, so they stay in it.
- A new **items** feature holds the Items page, made like the Categories page: a list with a pane for the chosen item (name and parent), and Merge and Delete. It is a new section, Items, with the shortcut `i`, between Categories and Settings.
- The undo message, buttons, fields, selects and key labels are the existing shared ones. The category icon is the existing shared one.
- The wallet total logic in the wallets feature is reused for the list's all-wallets balance through the feature's public face. If two features need it as a pure function, it moves to the shared money topic.
- The prototype's feature folder, route and sidebar entry never reach main.

### Keyboard

Placeholders in the prototype are replaced by these. Each is listed in the command palette.

| Where | Key | Does |
|---|---|---|
| anywhere | `t` | opens Transactions |
| anywhere | `i` | opens Items, except while a grid cell is selected |
| Transactions | `n` | the add pane, cursor in the quick line |
| Transactions | Alt+`[`, Alt+`]` | the add pane's date a day back or forward |
| Transactions | Alt+C | clears the batch |
| list | ↑ ↓, `j` `k` | the previous or next transaction, across days; its details show in the pane |
| list | `[`, `]` | the previous or next month |
| list | Enter, `l`, → | into the details pane |
| list | `d`, `u` | delete the chosen transaction, undo |
| quick line | ↑ ↓ | choose a suggestion; ↑ on an empty line selects the last grid row |
| quick line | Tab | takes the chosen suggestion, or "Create …" |
| quick line | Enter | takes the chosen suggestion; enters the line when it equals the typed text or when there is none |
| quick line | Esc | clears the line; on an empty line goes to the list |
| grid, selected | arrows, `h` `j` `k` `l` | move one cell |
| grid, selected | Enter, `i` | edit the cell |
| grid, selected | a digit, Backspace | clear the cell and retype |
| grid, selected | `d`, `u` | delete the row, undo |
| grid, selected | Esc | back to the quick line |
| grid or details, editing | Enter | keep; in the grid select the same field one row down (the quick line after the last row) |
| grid or details, editing | Tab | keep and select the next field |
| grid or details, editing | Esc | cancel |
| details | ↑ ↓, `j` `k` | the previous or next field |
| details | Enter | edit the field; on "to finish", switch it |
| details | `h`, ← | back to the list |
| details | Esc | back to the add pane |
| details | `d` | delete, with undo |

- The list, the grid and the details pane own their keys while they have the focus. They stop those keys from reaching the app's section shortcuts, so `i`, `h` and the other letters there never change page.
- Letters other than the ones above do nothing in the grid and do not start an edit.

## Testing Decisions

A good test here checks what the user or the next milestone can rely on: given this line, these pieces and this draft; given these transactions, this balance; after this merge and its undo, these transactions are where they were. It does not check which SQL ran, how components are split, or that a function was called.

The seams, agreed with the user. Three exist already; the reader is the one new one.

1. **Database functions on real SQLite (main seam).** Through the in-memory test database, as the wallets and categories tests do. Covered here:
   - adding: the sign from the kind, none counting as money out, "to finish" with no category, the rate copied on the date, `1` in the main currency, refused with no rate, refused with an archived wallet or category
   - changing:
     - the category across kinds flips the sign
     - clearing the category sets "to finish"
     - "to finish" refuses to clear without a category
     - a new wallet or date re-takes the rate
     - a later change of the rate leaves the transaction as it was
   - delete, restore, and each refused restore
   - the last category used with an item
   - wallet balances with transactions; archiving refused at a non-zero balance; deleting refused with transactions; the currency locked
   - the main currency locked once a transaction exists
   - categories: merge moves the transactions and undo moves exactly those back; delete refused with transactions; kind change refused with transactions in it or a child
   - items: names (empty, used, other case, Cyrillic), parent rules, merge moves the transactions and its undo, merge refused with children, delete refused when used or with children, restore and its refusals
   - the three device settings
2. **Pure functions.** Prior art: the wallet total, category tree, wallet form and shortcut tests.
   - **The quick-line reader, test-first, with many small cases:**
     - every marker
     - sums and decimal marks, too many decimals, a second amount
     - the longest known name, the item filling its category, letter case
     - `date:` in both forms, across a new year, a bad date
     - each later-milestone marker with its reason
     - an unknown item or category
     - the piece being typed at the end
     - the note last
   - The grid movement (selection and editing, the keys of the table above).
   - The list's day grouping, day totals and month inflow and outflow, including several currencies.
   - Writing a transaction back as a quick line, which the reader reads back to the same fields.
3. **The pages, rendered with the database functions replaced.** Prior art: the Categories and Wallets page tests. Covered:
   - Transactions page:
     - opening with the cursor in the quick line on the remembered date, wallet and text
     - the "Reads as" box
     - suggestions: equal-text Enter, "Create …" with Enter and with Tab
     - Enter refused with the reason
     - a line landing in the batch and the list
     - ↑ into the grid, editing a cell and a refused cell
     - delete and undo in the grid and in the list
     - the details pane fields and Esc
     - the date not jumping to today
   - Items page: rename, merge, delete, and their undo messages.
4. **One Playwright flow, offline and by keyboard only.** Prior art: the milestone 3 flow.
   - First start with a wallet. Enter ten lines with no mouse, among them a sum, a "Create …" item, a line with no category, an income line and a `date:` line.
   - Fix one in the grid and one in the details pane, delete one and undo.
   - Leave text in the quick line and set an earlier date and another wallet.
   - Restart the browser: the transactions, the balances, the date, the wallet and the text are as they were left.

Also:

- Stories cover the looks, in both themes with accessibility checks: the day card (with to finish, no category, income), the "Reads as" box (empty, read, unreadable), the details pane, and the item pane. A new UI primitive gets its own stories.
- The released list in the schema test gets the two tables.

## Out of Scope

- People, events, tags and shops, and their markers (milestone 5)
- Receipts, pasting several lines, "repeat the last row", discounts (milestone 6)
- Quantity, units, products and the last price hint (milestone 7)
- Transfers, refunds, periods, the original amount, changing the rate on a transaction, and the built-in categories (milestones 8 and 9)
- Debts and corrections (milestone 9)
- Search, filters, the "to finish" list and changing many transactions at once (milestone 10)
- A "Future" month tab, and any total for the whole evening
- Keeping the batch across a restart
- Sorting the Categories page by amount, or counts beside categories and items

## Further Notes

Choices the planning documents leave open, accepted by the user on 2026-12-21:

1. The entering place replaces the placeholder Transactions page. A new items feature holds an Items page made like Categories.
2. The Items section has the shortcut `i`. While a grid cell is selected, the grid keeps `i` for editing.
3. Items may have one parent item, one level deep.
4. With no rate valid on the date, the line or change is refused with the reason. A new date or wallet takes the rate valid then. A change of the rate itself never changes a transaction.
5. `date:` takes `12-18` and `2026-12-18`. A month and day means the latest such day not after today. A line on another day is saved there, and a message names the day.
6. "Empty row" is included. It stays on screen only, "not saved", until it has an amount. A saved transaction's amount cannot be cleared.
7. Undo of a delete: the shared undo message and `u`.
8. The category last used with an item comes from its newest transaction with a category.
9. The list shows every wallet's transactions unless one wallet is chosen. A `$wallet` piece changes that line only.
10. A category change across kinds flips the sign; clearing the category makes the line "to finish" and money out. Archived categories and wallets leave the pickers and stay on old transactions; parent categories can be picked.
11. Cells and detail fields have the same suggestions and "Create …" as the quick line.
12. Item names are used once ignoring case. An item with children cannot be merged. Undo of a merge moves exactly those transactions back.
13. The leftovers of milestones 2 and 3 are done here: balances include transactions, archiving a wallet needs a zero balance, a used wallet or category cannot be deleted, a category merge moves transactions, and a used category's kind is locked.
14. The quick-line text is saved on every change.
15. The list is day cards, not a grid. The grid is only the add form, and it is a batch that starts empty.
16. Older transactions are fixed in the details pane, by keyboard, in this milestone.
17. Clearing the batch is a key. A restart clears it too. Changing the date does not.
18. The add pane has "Date for all" and "Wallet, unless changed on a line" on top. The list follows the add pane's date while adding.
19. A row chosen in the grid is highlighted in the list. A delete and its undo show in both places.
20. The add pane is variant B and the details pane is variant C of the prototype.

Decided while writing this spec and not asked one by one:

- the batch total is "out" in the chosen wallet's currency
- the inflow and outflow card is in the main currency with stored rates when all wallets are shown
- "Stored as" in the details pane uses words, not ids (the prototype showed ids)
- the undo message moves to the bottom of the list column on this page
- moving through the list previews each transaction in the pane

The feature scope's "The entering place" still describes the page as rows of a grid with "that day's entries" shown. When this ships, its layout lines should be updated to say: a day-card list beside a pane, and the grid as the add form.

The milestone's "Done when" list and the common list in `docs/milestones/README.md` both apply.
