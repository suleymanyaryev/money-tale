# Debts, balance check and corrections

Status: ready-for-agent

Milestone: `docs/milestones/09-debts-balance-check-and-corrections.md`. Product rules: the sections "Debts", "Balance check and corrections", "Quick line" (with "Debt and transfer"), "The parts of a transaction" and "The entering place" of `docs/planning/feature-scope.md`. Tables: `docs/planning/data-model.md`, "Transactions" (with "What a row may hold, by kind") and "Categories". Decisions already made: `docs/adr/0004-the-amount-is-signed.md`. Words in **bold** are defined in `GLOSSARY.md`. Builds on `.scratch/transfers-and-money-details/spec.md`, `.scratch/people-events-tags-and-shops/spec.md` and `.scratch/wallets-currencies-and-rates/spec.md`.

## Problem Statement

When I lend Ali 500 and he gives 200 back, the app has no way to say so. An expense and an income would make my spending and my income look bigger than they are, and nothing would tell me that Ali still owes 300. I keep that in my head or in a note.

The app's wallets also drift from the real ones. In the evening my Cash wallet says 412.50 and my pocket holds 400. Today I can only invent an expense to make them agree, and when I remember next day that the 12.50 was a taxi, I have to find and rewrite that invented line.

The quick line reads everything the feature scope lists except `/debt`.

## Solution

I type a **Debt transaction** in the **Quick line**: `/debt @ali -500` is money out to Ali, `/debt @ali +200` is money in from him. It is the only line where I type a sign. It is an ordinary **Transaction** in the built-in category Debt with exactly one **Person**; it changes the wallet and is neither income nor expense.

The app works out the **Debt** with each person, per currency, from these transactions. The People list shows who owes me and whom I owe, the Wallets page shows the totals "Owed to you" and "Owed by you" in the **Main currency**, and a person's page shows their debt transactions with a running balance and the words lent, got back, borrowed and paid back. There I can "Settle", which fills the quick line with a repayment of exactly what is left, or "Forgive the rest", which closes the debt without changing any wallet.

On the Wallets page I can count a wallet: I type the money really in it, and the app records one **Correction** for the difference, or nothing when they agree. When I remember what the difference was, I give the correction a real category and it becomes a normal transaction. Its amount keeps its sign.

## User Stories

A debt transaction in the quick line

1. As the user, I want `/debt @ali -500` to record 500 out of my wallet to Ali, so that money lent is entered in one line.
2. As the user, I want `/debt @ali +500` to record 500 into my wallet from Ali, so that money borrowed or got back is entered the same way.
3. As the user, I want the same kind of line for lending, borrowing, getting back and paying back, so that I never choose among four kinds.
4. As the user, I want `/debt` among the category suggestions, so that I pick it as any category.
5. As the user, I want the amount read in the wallet's currency with its decimals, so that it works as on every line.
6. As the user, I want a debt line with no sign shown as "not saved" with the reason, so that the app never guesses the direction.
7. As the user, I want a debt line with no person shown as "not saved" with the reason, so that a debt always belongs to someone.
8. As the user, I want a debt line with two people shown as "not saved" with the reason, so that one debt transaction is with one person.
9. As the user, I want a signed amount on a line that is no debt marked as unreadable with the reason, so that a sign means one thing.
10. As the user, I want a new person created from the debt line by "Create …", so that I can lend to someone who is not in my list yet.
11. As the user, I want a group or an organisation as the person of a debt, so that any entry of the list can owe or be owed.
12. As the user, I want `$wallet` on a debt line, so that the money moves through the wallet I name.
13. As the user, I want `date:`, `#` tags and `;` with a note on a debt line, so that I can say when and what the loan was for.
14. As the user, I want `orig:100usd` on a debt line, so that a repayment in another currency says what it settles.
15. As the user, I want an item, a quantity, a shop, an event, a discount, `!refund`, `period:`, `rate:`, `fee:` or `?` on a debt line marked as unreadable with the reason, so that I know a debt transaction has none of them.
16. As the user, I want a sum after the sign refused with the reason, so that `-500+200` is never read two ways.
17. As the user, I want "Reads as" to show a debt line as Debt, the person, "Money out to Ali" or "Money in from Ali" with the amount, the wallet, the original amount, tags, date and note, so that I see what Enter will save.
18. As the user, I want Enter on a readable debt line to save it and clear the line, so that it works as any line.
19. As the user, I want a debt line among several pasted lines to become one debt transaction, so that pasting a day's lines works.
20. As the user, I want `/debt` refused while a receipt is open, with the reason, so that a receipt holds only what was bought.
21. As the user, I want "add to the open receipt" refused for a debt transaction, so that it can never become a line later.
22. As the user, I want `/correction` on a line refused with a hint to count the wallet, so that I learn where a correction is made.
23. As the user, I want every example single line of the feature scope to read as written, so that the documents and the app agree.

Seeing and fixing a debt transaction

24. As the user, I want a debt transaction in the grid after I enter it, as one row with the person, the wallet and the signed amount, so that I can check it where I typed it.
25. As the user, I want to type the amount of a debt row with its sign, and an amount with no sign refused with the reason, so that the direction is always mine.
26. As the user, I want to change the person of a debt row to another person, and none or two refused with the reason, so that it always has exactly one.
27. As the user, I want the cells a debt transaction never has left empty and passed over by the keys, so that I cannot put an item or an event on it.
28. As the user, I want the wallet, tags, note, date and original amount of a debt row changed as on any row, so that fixing it is familiar.
29. As the user, I want a debt transaction in the day card with the Debt icon, the person, "to" or "from", and the signed amount, so that I recognise it.
30. As the user, I want the details of a debt transaction to show Person, Amount with its sign, Wallet, Date, Original amount, Tags and Note, and nothing else, so that every fact has its row.
31. As the user, I want a change of a debt transaction's category refused with the reason, so that a debt never turns silently into spending.
32. As the user, I want Debt refused as the new category of an ordinary transaction, so that a debt is always made with its sign and its person.
33. As the user, I want delete and undo to work on a debt transaction as on any row, so that a wrong line costs nothing.
34. As the user, I want "Repeat the last row" to do nothing on a debt row, so that a debt is never copied into a half-made line.
35. As the user, I want a debt transaction to change its wallet's balance, so that the wallet shows the money really in it.
36. As the user, I want debt transactions left out of inflow, outflow and the day total when all wallets are shown, so that lending never looks like spending.
37. As the user, I want a debt transaction counted in the totals of a list filtered to its wallet, so that the list explains that wallet's balance.
38. As the user, I want a saved debt transaction written back as a quick line with its sign, so that what I read is what I could type.

The debt with a person

39. As the user, I want `/debt @ali -500` then `/debt @ali +200` to show that Ali owes 300, so that the app does the sum.
40. As the user, I want one balance per person, not per loan, so that a partial repayment is only another line.
41. As the user, I want a debt in USD and a debt in TMT with one person kept as two balances, so that currencies are never mixed.
42. As the user, I want a debt counted in the currency of the wallet it moved through, so that the balance is in the money that really moved.
43. As the user, I want a debt transaction with an original amount counted as that amount in that currency, so that 1950 TMT received for a 100 USD debt lowers the debt by 100 USD.
44. As the user, I want a loan given from a TMT wallet but named in USD (`/debt @ali -1950 orig:100usd`) to be a debt of 100 USD, so that a debt can be in a currency I hold no wallet in.
45. As the user, I want the balance to cross zero in one line, so that Ali giving me 500 when he owes 300 leaves me owing him 200.
46. As the user, I want a debt from before the app recorded as a first debt transaction, so that old debts need nothing special.
47. As the user, I want merging two people to add their balances, so that a duplicate name loses nothing.
48. As the user, I want a person with debt transactions refused for deletion, as any person in use is, so that a debt never loses its person.

The debts list and the totals

49. As the user, I want the People list to show, beside each person, what they owe me or I owe them in each currency, so that I see debts where I see people.
50. As the user, I want the people whose balance is not zero in a "Debts" group at the top of the People list, so that the debts list is one glance.
51. As the user, I want a person whose balances are all zero left out of that group, so that settled debts do not clutter it.
52. As the user, I want "owes you" and "you owe" said in words and not only by a sign, so that I never misread the direction.
53. As the user, I want the totals "Owed to you" and "Owed by you" on the Wallets page, beside the total of the wallets, so that I see what I have and what is out.
54. As the user, I want the two totals in the main currency, with other currencies converted with today's rate, so that they are comparable to the wallets' total.
55. As the user, I want the totals left out of the wallets' total, so that the total stays the money I hold.
56. As the user, I want a currency with no rate today named beside the totals, as the wallets' total does, so that I know a total is incomplete.
57. As the user, I want the two totals hidden when nobody owes and I owe nobody, so that the page stays as it is until I use debts.
58. As the user, I want to go from the totals to the People list by keyboard, so that the details are one step away.

A person's page

59. As the user, I want a person's page to show each of their balances with its currency, in words ("Ali owes you 300.00 TMT"), so that I see where we stand.
60. As the user, I want the person's debt transactions listed with the date, the signed amount, the note and the balance after each, so that I can follow how the debt came to be.
61. As the user, I want each debt transaction to say lent, got back, borrowed or paid back, worked out from the balance before it, so that I read the history in my own words.
62. As the user, I want a line that crosses zero to say both parts ("got back 300, borrowed 200"), so that the words stay true.
63. As the user, I want the running balance kept per currency, so that a USD line never changes the TMT balance.
64. As the user, I want two debt transactions of one day in the order I entered them, so that the running balance reads as it happened.
65. As the user, I want the person's other transactions still listed under the debt transactions, so that the page shows everything for or from them.
66. As the user, I want rename, merge and delete to stay on the person's page as they are, so that nothing I know moves.

Settle

67. As the user, I want "Settle" beside each balance that is not zero, so that I can close one currency at a time.
68. As the user, I want Settle to open the entering place with the quick line filled with a repayment of exactly what is left, so that Enter records it.
69. As the user, I want the filled line to have the right sign: `+` when the person owes me, `-` when I owe, so that I do not think about direction.
70. As the user, I want the filled line to name my first active wallet of the debt's currency, so that the amount is in the right money.
71. As the user, I want to change the amount, wallet, date or note of the filled line before Enter, so that a partial or a late repayment is the same step.
72. As the user, I want Settle, when I have no active wallet in the debt's currency, to fill the line with `orig:` holding what is left and no amount, so that I type what really moved.
73. As the user, I want the line Settle fills added below text already left in the quick line, so that nothing I typed is lost.
74. As the user, I want Settle by a key listed in the palette, so that I never need the mouse.

Forgive the rest

75. As the user, I want "Forgive the rest" beside each balance that is not zero, so that I can close a debt nobody will pay.
76. As the user, I want it to ask for a category, a wallet of the debt's currency and a note, with the wallet prefilled, so that it is three fields at most.
77. As the user, I want it to write a debt transaction that brings the balance to zero and an expense of the same amount with that person, in one wallet, so that the wallet's balance does not change and the loss is counted as spending.
78. As the user, I want it to write an income in place of the expense when I am the one forgiven, so that the gain is counted as income.
79. As the user, I want only expense categories offered when I forgive and only income categories when I am forgiven, so that the pair always cancels.
80. As the user, I want both transactions written together or not at all, so that a wallet is never left changed.
81. As the user, I want both dated today and holding my note, so that I can find them.
82. As the user, I want one undo to remove both, so that a wrong forgive costs nothing.
83. As the user, I want Forgive refused with the reason when I have no active wallet in the debt's currency, so that the pair is never written in the wrong money.
84. As the user, I want Forgive by a key listed in the palette, so that I never need the mouse.

Counting a wallet

85. As the user, I want "Count" on a wallet's pane, so that I can check one wallet at the end of the evening.
86. As the user, I want to type the money really in the wallet, in its currency, so that I only say what I see.
87. As the user, I want a sum as the counted amount (`300+80+20`), so that I can count notes and coins in parts.
88. As the user, I want to see the app's balance and the difference while I type, so that I know what Enter will record.
89. As the user, I want Enter to record one correction for the difference, so that the wallet then shows the counted amount.
90. As the user, I want no correction when the amounts agree, and to be told they agree, so that a good count leaves no trace.
91. As the user, I want a minus correction when the wallet holds less than the app says and a plus one when it holds more, so that the sign is the direction of the missing money.
92. As the user, I want the correction dated today on the counted wallet, so that it sits where the count happened.
93. As the user, I want a message that says what was recorded, with an undo, so that a mistyped count is one key to take back.
94. As the user, I want counting to be optional and per wallet, so that I check only what I can count.
95. As the user, I want Count by a key listed in the palette, so that I never need the mouse.
96. As the user, I want a counted amount I cannot have typed right (not a number) kept in the field with the reason, so that nothing wrong is recorded.

A correction as a transaction

97. As the user, I want a correction in the day card with the Correction icon and its signed amount, so that I can find it later.
98. As the user, I want a correction counted in its wallet's balance, so that the balance equals what I counted.
99. As the user, I want to give a correction a real category in its details, so that it becomes a normal transaction when I remember what it was.
100. As the user, I want a minus correction to move only to an expense category, with an income category refused with the reason, so that missing money never becomes income.
101. As the user, I want a plus correction to move to an income category, so that found money I can explain is income.
102. As the user, I want a plus correction moved to an expense category to become a refund, so that money back lowers that category.
103. As the user, I want the amount to keep its sign through that change, so that the wallet's balance does not move.
104. As the user, I want to add an item, people, a shop and the other fields once it has its category, so that it is as complete as a typed line.
105. As the user, I want to change a correction's amount, date, wallet, tags and note while it is still a correction, with the sign kept, so that I can fix a wrong count.
106. As the user, I want a correction refused as a receipt line, so that a receipt holds only what was bought.
107. As the user, I want Correction refused as the new category of an ordinary transaction, and Debt and "no category" refused for a correction, so that a correction is only made by counting and only leaves to a real category.
108. As the user, I want delete and undo to work on a correction as on any row, so that a wrong one goes.

The built-in categories

109. As the user, I want Debt and Correction to exist in every database, new and old, so that debts and counting work without setup.
110. As the user, I want Correction left out of the category suggestions, so that I never put a typed line in it.
111. As the user, I want Debt and Correction in the "Built in" group of the Categories page, with nothing to do to them, so that I know they exist and cannot break them.
112. As the user, I want rename, move, merge, archive and delete refused for both, so that the app's own categories stay whole.
113. As the user, I want a category of mine refused the names Debt and Correction, so that `/debt` means one thing.

Everywhere

114. As the user, I want all of this to work offline and to be there after a restart, so that it is as safe as every other line.
115. As the user, I want to do all of it by keyboard, with each new shortcut in the palette, so that the evening stays fast.
116. As the user, I want every new screen readable at phone width and in both themes, so that I can look up a debt on the phone.

## Implementation Decisions

### Tables

- No new table and no new column. A debt transaction and a correction are rows of `transactions`.
- One new migration inserts the two **Built-in categories** with fixed ids: `debt` (named Debt) and `correction` (named Correction), both with an empty kind, each with an icon and a colour from the app's sets. It runs on a new database and on an existing one. No stored transaction changes.
- The released list in the schema test does not change.

### What a row may hold (kept by the database layer)

Checked inside the write, with the existing integrity error. This completes the table "What a row may hold, by kind" of the data model.

- **Debt transaction:** category `debt` and exactly one person. It has a date, a wallet, a signed amount, tags, a note and an optional original amount and currency. Never an item, product, quantity, unit, size, shop, event, price before discount, period, refund mark, "to finish" mark, typed rate, receipt or `transfer_id`.
- **Correction:** category `correction`. Never a receipt or a `transfer_id`. Its amount is not zero.
- **Ordinary:** never in Debt or Correction.
- The sign of a debt transaction and of a correction is stored in the amount and nowhere else (ADR 0004). The original amount of a debt transaction carries the same sign.

### Database functions: transactions

- **The draft** gains a direction, money in or money out. It is required with the category `debt` and refused with every other category. The amount stays unsigned in the draft; the direction gives its sign.
- **Adding** in `debt` is refused without exactly one person, and with any field a debt transaction never has. Adding in `correction` through the ordinary add is refused: a correction is made by counting.
- **Changing a debt transaction.** Date, wallet, amount, direction, person, tags, note and original amount change as on any row. A change that does not mention the direction keeps the sign. People other than exactly one are refused. A change of its category is refused. A rate is taken from the list, as on any row with no typed rate.
- **Changing an ordinary transaction** to the category `debt` or `correction` is refused.
- **Changing a correction.** While it stays in Correction, a change keeps its sign. A change of its category: to `debt`, to `transfer` or to none is refused; a minus correction is refused an income category; a plus correction in an expense category becomes a **Refund**; in every accepted case the amount keeps its sign. After the change the row is an ordinary one.
- **Receipts.** Adding a debt transaction or a correction to a receipt is refused.
- **Delete and restore** are the ordinary ones.
- The rows of the month query already carry what the list needs (category, people, signed amount).

### Database functions: debts

A new module for debts in the database layer. It reads rows of `transactions`; nothing is stored for a debt.

- **What a debt transaction counts.** Its original amount in its original currency when filled, otherwise its amount in its wallet's currency.
- **The debt** with a person in a currency is minus the sum of what their debt transactions count. Above zero, the person owes the user; below zero, the user owes the person.
- **Balances query.** One row per person per currency, with the debt. Rows at zero are left out. It serves the People list and the totals.
- **Debt transactions of a person.** All of them, with date, entering order, counted amount and currency, wallet and note, for the running balance.
- **Forgive.** Takes the person, the currency, a wallet, a category, a date and a note. Inside one write it reads the debt, refuses when it is zero, when the wallet's currency is not the debt's or the wallet is archived, and when the category's kind does not fit (expense when the person owes, income when the user owes). It writes the debt transaction that closes the balance and the expense or income of the same amount with that person, both in that wallet, and returns both. Its restore deletes both.
- **Merging two people** needs no change: the links move, so the balances add. A test proves it.

### Database functions: wallets

- **Count.** Takes a wallet, the counted amount in whole minor units and a date. Inside one write it reads the wallet's balance and, when the two differ, inserts one correction for counted minus balance, with the rate valid on the date, and returns it. When they agree it writes nothing and returns nothing. An archived wallet is refused.

### Database functions: categories

- Save, move, merge, archive and delete are refused for the two new built-in ids, as for the others. A user category cannot take the names Debt and Correction, without regard to capitals. A database that already has such a category keeps it, and where a name is looked up the built-in one wins.

### The quick-line reader

The reader stays one pure function.

- **A debt line** is a line whose category is Debt. Its form: `/debt`, one `@` person, an amount with `+` or `-` glued in front, then optionally `$` wallet, `orig:`, `date:`, `#` tags, and last `;` and a note. Any order, except that the note is last.
- The reading's draft gains the direction. The fields of the reading gain the direction for "Reads as".
- **"Cannot save" on a debt line,** like a missing amount: no sign; no person; more than one person. Each with its reason.
- **Unreadable on a debt line,** each marking its own piece with a reason: bare text (an item or product), a quantity, `*`, `shop:`, `^`, `was:`, a percent, `!refund`, `period:`, `rate:`, `fee:`, `?`, a sum after the sign.
- **A signed amount on any other line** is unreadable, with a hint that a sign is typed only with `/debt`. `-10%` keeps its meaning.
- **`/debt` while a receipt is open** is unreadable, with the reason.
- **`/correction`** is unreadable, with a hint to count the wallet on the Wallets page.
- `orig:` on a debt line follows the existing rules (refused in the wallet's own currency).
- **Writing back.** A saved debt transaction is written as `/debt @person` and the signed amount, then the wallet, `orig:`, tags, `date:` and the note. Read again, it gives the same fields. A correction is not written back as a quick line.

### Suggestions

- The category suggestions offer Debt, except while a receipt is open. They never offer Correction.

### "Reads as"

- A debt line shows Category (Debt), Person, the direction with the amount ("Money out to Ali" or "Money in from Ali"), Wallet, Original amount, Tags, Date and Note. It does not say lent or got back; those words need the person's history and stand on the person's page.

### The grid

- A debt transaction entered in the quick line joins the grid as one row in the existing columns. Its Category cell shows Debt and cannot be edited. The item, quantity, Per unit, Last and Event cells are empty and passed over by the keys, as on a transfer row.
- Its Amount cell shows and reads the amount with its sign. An amount with no sign is refused in the cell with the reason.
- Its People cell holds exactly one person. Wallet, Tags and Note work as on any row. Its More cell reads and writes only `orig:` and `date:`.
- The stored part shows the signed amount with its currency.
- A debt row cannot be repeated. An empty row cannot become a debt transaction: Debt is refused in its Category cell with a hint to type the line.
- A correction never joins the grid; it is made on the Wallets page.

### The day cards

- A debt transaction is one row: the Debt icon, "To Ali" or "From Ali", the tags and note, and the signed amount with no income or expense colour.
- A correction is one row: the Correction icon, "Correction", and the signed amount.
- **Totals.** With all wallets shown, debt transactions are left out of the day total and of inflow, outflow and net, as transfers are. With one wallet shown, they count by their sign. A correction counts by its sign in both views: missing money is outflow and found money is inflow until it gets its category.

### The details pane

- **A debt transaction** has its own set of rows: Person (exactly one), Amount (typed with its sign), Wallet, Date, Original amount, Tags and Note. Its title is Debt. The "stored" column says in words which way the money moved.
- **A correction** uses the ordinary details. Its Category row shows Correction and takes a category; a refused one stays in the row with the reason. Its Refund row is not offered while it is a correction. Its Amount is typed without a sign and keeps the one it has.

### The Wallets page

- Under the wallets' total, two lines: "Owed to you" and "Owed by you", each in the main currency. Each balance of the balances query is converted with today's rate and rounded on its own; the ones above zero add up to the first, the ones below zero to the second. They are not part of the wallets' total. A currency with no rate today is named by the existing missing-rates notice. Both lines are hidden when there is no balance.
- The two lines are one link to the People list, with a key.
- **Count** is an action of the chosen wallet's pane, with a key. It shows the app's balance, one field for the counted amount (read with the wallet's decimals; a sum works; a minus is allowed, as for an opening balance) and the difference while typing. Enter calls the count function. The message says "Correction of −12.50 TMT recorded" with an undo that deletes it, or "Cash agrees. Nothing recorded." An archived wallet has no Count.

### The People list and the person's page

- The People tab of Lists reads the balances. People with a balance stand first, under a "Debts" heading, each with its balances in words: "owes you 300.00 TMT", "you owe 100.00 USD". The others follow as today.
- The pane of a chosen person (the person's page) gains, above what it has:
  - one line per balance, in words, with **Settle** and **Forgive the rest**, each with a key;
  - "Debt transactions": every debt transaction of the person, newest first, with the date, the word or words, the signed counted amount with its currency, the note, and the balance of that currency after it.
- "Latest transactions" stays the five newest and leaves debt transactions out.
- **The words and the running balance** are one pure function over the person's debt transactions in date and entering order, per currency. Money out when the person owes or nothing is owed: lent. Money in when the person owes: got back, and past zero, got back and borrowed. Money in when the user owes or nothing is owed: borrowed. Money out when the user owes: paid back, and past zero, paid back and lent.
- **Settle** writes one quick line and opens the entering place with it: `/debt @person`, the sign that lowers the debt, what is left, and the first active wallet of the debt's currency in the wallets' order. With no such wallet the line is `/debt @person orig:<left><currency>` with no amount, which reads as "not saved" until the amount is typed with its sign. The line is added below text already kept in the quick line, with the cursor at its end. The user enters it as any line.
- **Forgive the rest** opens a small form in the pane: Category (expense categories when the person owes, income categories when the user owes), Wallet (active wallets of the debt's currency, the first prefilled) and Note (prefilled "Forgiven"). Saving calls the forgive function with today's date. The message has an undo that removes both rows. With no active wallet of that currency the action says so and opens no form.

### The Categories page

- The "Built in" group shows Debt and Correction too, each with its icon and one line saying what makes it.

### Keys and commands

- New commands, each with a key listed in the palette: count the chosen wallet; go from the Wallets page to the debts; settle and forgive on the chosen person (acting on the first balance when there are several; the buttons act on their own).
- Delete and undo keep their keys.

### Where the code lives

- Database layer: a new debts module; the migration; changes to the transactions, wallets, categories and receipts modules.
- Shared: the list of built-in categories gains Debt and Correction.
- Transactions feature: the reader, suggestions, "Reads as", cell values, grid rows, day entries and cards, month flows, the details, and one exported way to put a line into the kept quick-line text and open the entering place.
- Wallets feature: the two totals, Count.
- Lists feature: the balances in the People list, the debts of the person's pane, the running balance and words, Settle, the Forgive form.
- Categories feature: nothing but the two new rows of the "Built in" group.
- No new feature folder and no new page or route.

## Testing Decisions

A good test checks what the user or the next milestone can rely on: this line reads as this debt transaction; after these two lines Ali owes 300; after this count the wallet's balance is the counted amount. It does not check which SQL ran, how components are split, or that a function was called.

The seams are the ones milestones 4 to 8 use. No new seam.

1. **Database functions on real SQLite (main seam).** Prior art: the transactions, transfers, people, wallets, categories and receipts tests on the in-memory test database, and the migrations test. Covered:
   - the two built-in categories exist after the migrations run on an empty database and on one at the previous version; rename, move, merge, archive and delete of each refused; their names refused for a user category
   - a debt transaction added with each direction: the sign, the category, the one person, the wallet's balance changed
   - each refusal: no direction, a direction with another category, no person, two people, each field a debt transaction never has, a receipt
   - the done-when line: money out 500 then money in 200 with Ali gives a debt of 300
   - a debt in USD and one in TMT with one person are two balances; a balance at zero is left out
   - a repayment in another currency with an original amount lowers the debt by the original amount, in the original currency
   - a balance that crosses zero
   - merging two people adds their balances; undoing the merge splits them again
   - changing a debt transaction's amount, direction, person, wallet and date; its category change refused; an ordinary transaction refused Debt and Correction
   - forgive, both ways: the balance at zero, the wallet's balance unchanged, the second row an expense (or an income) with that person; each refusal; its restore removes both rows
   - count: one correction for the difference with the right sign, the wallet's balance then equal to the counted amount; no row when they agree; a second count after the first writes nothing
   - a minus correction moved to an expense category keeps its amount and is refused an income category; a plus correction moved to an income category, and to an expense category as a refund, keeps its amount; Debt, Transfer and no category refused
   - a correction's amount changed with the sign kept; a correction refused as a receipt line
2. **Pure functions.** Prior art: the quick-line reader, suggestions, cell value, grid rows, day entries, day cards, month flows, details and wallet total tests.
   - **The reader, test-first:** `/debt @ali -500` and `+500`; no sign, no person and two people as "cannot save" with their reasons; each unreadable piece with its reason; a signed amount on another line; `/debt` with an open receipt; `/correction`; `orig:` on a debt line; a debt line among several lines; write-back read again to the same fields; every example single line of the feature scope
   - the running balance and the words, for each of the four words, both crossings, two currencies and two lines on one day
   - the two totals: mixed directions and currencies, each rounded on its own, a currency with no rate
   - the line Settle writes: both signs, the wallet chosen, the case with no wallet of that currency
   - the cells of a debt row: the signed amount, the one person, the passed-over cells, the More cell
   - day entries, day totals and month flows: a debt transaction left out with all wallets and counted with one; a correction counted by its sign
   - the People list's order and the words beside a name
   - the count form: the difference shown, a sum, a text that is no number
3. **The pages, rendered with the database functions replaced.** Prior art: the Transactions, Wallets, People and Categories page tests, with the commands and the shortcut listener mounted. Covered:
   - Transactions: typing a debt line and seeing "Reads as"; "not saved" with the reason for no sign and for two people; Enter adding the row to the grid and the day card; the signed amount edited in the grid; `/debt` refused while a receipt is open; the details of a debt transaction; a correction given a category in its details, with a refused one
   - Wallets: the two totals shown and hidden; Count by keyboard with a difference, with none, and its undo
   - People: the "Debts" group; a person's balances, debt transactions and words; Settle opening the entering place with the filled line; the Forgive form, its category list for each direction, and its undo
   - Categories: the four rows of the "Built in" group
4. **One end-to-end test, offline and by keyboard only.** Prior art: the milestone 4 to 8 flows. Enter `/debt @ali -500` and `/debt @ali +200`, see "owes you 300.00" in the People list and "Owed to you" on the Wallets page, settle from Ali's page with Enter and see the debt gone, count a wallet with a difference and see its balance, restart the browser, give the correction an expense category and see the balance unchanged.

Stories: the day card (a debt transaction each way, a correction each way), the batch grid (a debt row, a refused amount with no sign), "Reads as" (a debt line, a debt line with an original amount), the details pane (a debt transaction), the person's pane (no debt, one balance, two currencies with a crossing in the history, the Forgive form), the People list with a "Debts" group, the wallet pane with Count (a difference, agreeing), the Wallets page totals, and the "Built in" group with four rows.

## Out of Scope

- Due dates, reminders, interest, repayment schedules and separate loans per person (later versions).
- A page or a section of its own for debts. The debts list is the top of the People list.
- The words lent, got back, borrowed and paid back anywhere but the person's page.
- Turning a correction into a debt transaction or a transfer, and turning a debt transaction into anything else. The user deletes it and types the line.
- Making a debt transaction from an empty grid row.
- A sum after the sign of a debt line, and `rate:` on a debt line.
- Forgiving through a wallet of another currency. The user types the two lines, the debt one with `orig:`.
- Counting a wallet for a past day, and changing an earlier correction on a new count. Each count writes a new correction dated today.
- Opening a transaction from the person's page, and listing more than the five latest other transactions (search is milestone 10).
- Reports. Milestone 14 leaves debt transactions out and shows corrections as their own line.
- Fetching rates.

## Further Notes

**Choices the planning documents leave open**, accepted by the user on 2026-12-23. Choices 1 to 3 and 14 were then replaced by "Settled with variant B" below:

1. The debts list is a "Debts" group at the top of the People list, and the Wallets page shows only the two totals, as a link to it. No Debts page.
2. Settle fills the quick line and opens the entering place; it is not a form. The user presses Enter there.
3. Settle names the first active wallet of the debt's currency; with none, it fills `orig:` and leaves the amount to the user.
4. Forgive is a small form (category, wallet, note) on the person's page, written in one write, and needs a wallet in the debt's currency.
5. With all wallets shown, the day total and the inflow and outflow leave debt transactions out, as they leave transfers out. With one wallet shown, they count.
6. A correction counts by its sign in the day total and in inflow and outflow, in both views, until it gets a category.
7. A debt line takes no sum and no `rate:`, and a debt transaction is never "to finish".
8. A debt transaction never changes its category and an ordinary transaction never becomes one. A correction leaves only to an expense or income category the user manages, or Commission.
9. Each count writes a new correction dated today. Nothing is merged with an earlier correction.
10. The counted amount may be a sum and may be below zero.
11. While it is a correction, a row may hold the fields of an ordinary line, as the data model's table says (only a receipt and a `transfer_id` are refused). The count itself fills none of them.
12. `orig:` on any debt line, not only on a repayment, makes the debt count in the original currency.
13. In the grid a debt transaction is a row in the same columns with a signed amount. It has no layout of its own.
14. The person's page lists every debt transaction, and keeps the five latest of the others.
15. The keys for Count, Settle and Forgive are chosen by the agent that builds them, among the free ones, and listed in the palette.

**The prototype** showed three variants in a throwaway worktree (branch `prototype/m09-debts`), to be deleted when the milestone is built. The user chose variant B, "a Debts page of its own", on 2026-12-23. A (a "Debts" group in the People list, Settle filling the quick line) was not chosen: the person's pane is too narrow for the history and Settle leaves the page. C (debts under the wallets) was not chosen: the right pane of the Wallets page would mean two things.

**Settled with variant B**, accepted by the user on 2026-12-23. Where these differ from the sections above (user stories 49 to 51, 58 and 67 to 74, "The People list and the person's page", "The Wallets page", "Where the code lives", choices 1 to 3 and 14), these win:

1. **A Debts page.** A new **Page** "Debts" in the main navigation, after Wallets, at `/debts`, with the key `prefix b`. It is a new feature folder with its route. Pane 1, on the left: the totals "Owed to you" and "Owed by you" as two cards, then the people whose balance is not zero, each with its balances in words ("owes you 300.00 TMT", "you owe 100.00 USD"), and under the list one line saying a debt starts with a line such as `/debt @ali -500` in Transactions. Pane 2, on the right: the chosen person.
2. **The chosen person** on the Debts page: the name, a link "Open in People", one line per balance in words with Settle and Forgive the rest, then "Debt transactions" as a table with the columns Date, What (the word or words with their amounts), Amount (signed, with its currency), Note and Balance after (in words), newest first. This is the person's page of the feature scope for debts.
3. **Settle is a form** on that page, opened under the balance it settles: wallet (the active wallets of the debt's currency, the first prefilled; its label says "Into wallet" when the person owes and "From wallet" when the user owes), Amount (prefilled with exactly what is left), Date (today) and Note. Enter saves one debt transaction through the ordinary add, with the direction that lowers the debt; Esc cancels. The page stays on the person, who shows "Nothing owed" for that currency once it is at zero. The message has an undo. With no active wallet of the debt's currency the form does not open, and the action says to type the repayment in the quick line with `orig:`. A repayment in another currency is always typed in the quick line.
4. **Forgive the rest** is the form of the section above, on the Debts page.
5. **The Wallets page** shows the two totals under the wallets' total as one link to the Debts page.
6. **The People tab** keeps its list and its pane as they are. The pane of a person who has any debt transaction gains one line per balance in words, or "Nothing owed", as a link to that person on the Debts page. "Latest transactions" stays as it is today, debt transactions included.
7. **A person at zero** is not in the list of the Debts page but opens there from the People tab, with the whole history.
8. **Nothing is put into the quick line** by this milestone, so the Transactions feature exports nothing new. Starting a debt from the Debts page is only the hint of point 1.
9. **The rows of the history are not opened.** A wrong debt transaction is fixed on the Transactions page.
10. **Count, the day card rows and the grid row** look as in the prototype: Count as an action of the wallet's pane with the app's balance, one field and the live difference; "To Ali" and "From Ali" with the Debt icon and a signed amount with no income or expense colour; "Correction" with its icon; the debt row in the grid's existing columns. The icons are handshake for Debt and coins for Correction.
11. **Tests and stories follow:** the page test of People becomes one of the Debts page (the list and the totals, a person's balances and history, the Settle form saving exactly what is left and its undo, the Forgive form) plus the link line on the People tab; the pure test of "the line Settle writes" goes; the end-to-end flow settles through the form. Stories: the Debts page's list with totals, the chosen person (one balance, two currencies with a crossing, at zero), the Settle form and the Forgive form.

**Settled while building**, chosen by the agent on 2026-12-23 and not yet confirmed by the user. They fill gaps found when the code was read, and win over the sections above:

1. **The More cell of a debt row** also holds the note when the grid is narrow and the Note column is folded away, as on a transfer row.
2. **A correction's details show no quick line,** because a correction is not written back as one.
3. **Debt is offered only by the quick line's suggestions,** with no receipt open. The category cell of the grid and the details neither offer nor accept it.
4. **Imports between features** go one way: Debts imports Wallets, and Lists imports Debts. The pure function for the two totals lives in the Wallets feature, which exports it with the missing-rates notice. The words of a balance and the way to choose a person on the Debts page live in the Debts feature, which exports them to Lists. "Open in People" is a link that carries the person in the URL (`/lists/people?person=<id>`), so that Debts does not import Lists. The reader of a sum moves from Transactions to the shared money code, for Count.
5. **The "out" total of the entered batch** leaves debt transactions out, as it leaves transfers out.
6. **The sign** of a debt transaction or a correction is never worked out again from its category on a change: it is kept unless a debt's direction is given.
7. **The rate after a date change** follows the existing rule of an ordinary row, also where that rule keeps the old rate.
8. **Debt and Correction are refused** where a category is given (add, change of category, receipt line), and not where a stored row is read, changed otherwise or restored.
9. **A correction never counts as the last use of an item,** so Correction is never filled into a new line.
10. **The message of a count that agrees** names the wallet: "Cash agrees. Nothing recorded." for the wallet Cash.

**Done-when lines and where they are proven:** "`/debt @ali -500` then `/debt @ali +200` shows that Ali owes 300" in the debts database tests and the end-to-end test; "no sign, no person or two people is shown as not saved" in the reader tests and the Transactions page test; "two balances, and the totals convert with today's rate" in the debts database tests and the totals' pure tests; "a repayment in another currency lowers the debt by the original amount" in the debts database tests; "Settle proposes a repayment of exactly what is left" in the Debts page test; "Forgive the rest brings the balance to zero and leaves the wallet unchanged" in the debts database tests; "merging two people adds their balances" in the debts database tests; "one correction for the difference, and none when the amounts agree" in the wallets database tests; "a minus correction can move only to an expense category, and its amount keeps its sign" in the transactions database tests; "a debt transaction is refused as a receipt line" in the reader tests and the receipts database tests.

**When this ships:** tick the boxes in `docs/milestones/09-debts-balance-check-and-corrections.md` and check its common list in `docs/milestones/README.md`. In the feature scope, say that the debts list is a Debts page, that Settle is a form prefilled with what is left, what Forgive asks for, and how the day totals treat debt transactions and corrections. In the data model's table "What a row may hold, by kind", add the refund mark, the "to finish" mark and a typed rate to what a debt transaction never has.
