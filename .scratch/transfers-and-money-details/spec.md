# Transfers and money details

Status: ready-for-agent

Milestone: `docs/milestones/08-transfers-and-money-details.md`. Product rules: the sections "Transfers and fees", "Currencies and rates", "Refunds and periods", "The entering place" and "Quick line" (with "Debt and transfer") of `docs/planning/feature-scope.md`. Tables: `docs/planning/data-model.md`, "Transactions" and "Categories". Decisions already made: `docs/adr/0002-transfer-is-two-linked-transactions.md` and `docs/adr/0004-the-amount-is-signed.md`. Words in **bold** are defined in `GLOSSARY.md`. Builds on `.scratch/wallets-currencies-and-rates/spec.md`, `.scratch/entering-single-lines/spec.md`, `.scratch/receipts/spec.md` and `.scratch/quantity-units-and-products/spec.md`.

## Problem Statement

When I take 520 from Cash and put it on Home Balance, the app has no way to say so. I would have to type an expense and an income, which makes both my spending and my income look bigger than they are. When I change 100 USD at the bazaar and get 1950 TMT, there is nowhere to put the two amounts or the 5 the bank took.

The app also cannot record the rarer facts about an amount. A gift I paid as 900 TMT was priced at $50, and that price is lost. A line paid from my USD card on a day the bazaar rate was 19.5 takes the rate from my list and I cannot correct it. Money a shop gave back for expired juice can only be typed as income, so the juice still counts in full under food. And a salary paid in December for October looks like December's salary.

The quick line already knows these words exist: `>`, `fee:`, `orig:`, `rate:`, `!refund` and `period:` are each refused with "comes in milestone 8".

## Solution

I type a **Transfer** once in the **Quick line**: `$cash > $home 520`. The app writes two linked **Transactions**, one out of Cash and one into Home Balance, and shows them as one row. For an exchange I add what arrived or the rate: `$usd > $cash 100 = 1950` or `$usd > $cash 100 rate:19.5`. With `fee:5` the app writes a third transaction, the **Fee**, as an expense in the built-in category Commission on the from wallet. The halves change only together, and deleting the transfer deletes all of it, with one undo. A transfer is never income or expense, and it cannot be typed while a **Receipt** is open.

After I save an exchange with the **Main currency** on one side, the app offers to make its **Rate** the current one in my rate list.

On an ordinary line I can now also type:

- `orig:50usd`, the **Original amount**: what the price was named in when that differs from what left the wallet.
- `rate:19.5`, the rate of this one transaction, in place of the one from my list.
- `!refund`, which marks the line as a **Refund**: money back in an expense category, which raises the wallet and lowers the category.
- `period:2026-10` or `period:2026-06..2026-11`, the **Period** the money is for.

All four are also held by the "More" field of the grid and have their own rows in the details of a transaction.

## User Stories

A transfer in the quick line

1. As the user, I want `$cash > $home 520` to record 520 moved from Cash to Home Balance, so that I enter moved money once.
2. As the user, I want the app to write both halves of a transfer itself, so that a half is never there alone.
3. As the user, I want the amount of a transfer read in the from wallet's currency with its decimals, so that `100` out of a USD wallet is 100.00 USD.
4. As the user, I want a sum as the amount (`$cash > $home 200+320`), so that it works as on every other line.
5. As the user, I want wallet suggestions after `$` on both sides of `>`, so that I pick both wallets as I pick one today.
6. As the user, I want a transfer with the same wallet on both sides refused with the reason, so that I see my slip at once.
7. As the user, I want a transfer that names an archived wallet refused with the reason, so that it works as a single line does.
8. As the user, I want a `>` with a wallet missing on either side refused with the reason, so that nothing is guessed.
9. As the user, I want a transfer to take the date at the top, so that it lands on the day I am working on.
10. As the user, I want `date:` on a transfer line, so that one transfer of another day needs no change at the top.
11. As the user, I want `#` tags on a transfer, so that I can label it.
12. As the user, I want `;` and a note on a transfer, so that I can say what it was for.
13. As the user, I want an item, a category, a person, an event, a shop, a quantity, a discount, `!refund`, `period:`, `orig:` or `?` on a transfer line marked as unreadable with the reason, so that I know a transfer has none of them.
14. As the user, I want `/transfer` on a line refused with a hint to type `$from > $to amount`, so that I learn the way.
15. As the user, I want "Reads as" to show a transfer as From, To, the amount out, the amount in, the rate, the fee, tags, date and note, so that I see what Enter will save.
16. As the user, I want Enter on a readable transfer to save it and clear the line, so that it works as any line.
17. As the user, I want a transfer among several pasted lines to become one transfer, so that pasting a day's lines works.

An exchange

18. As the user, I want `$usd > $cash 100 = 1950` to record 100 USD out and 1950 TMT in, so that each wallet gets its own amount.
19. As the user, I want the amount after `=` read in the to wallet's currency, so that its decimals are right.
20. As the user, I want `$usd > $cash 100 rate:19.5` to work out 1950 TMT in, so that I can type the rate I was told.
21. As the user, I want `$cash > $usd 1950 rate:19.5` to work out 100 USD in, so that the rate means the same in both directions: main currency per one unit of the other.
22. As the user, I want the amount worked out from a rate rounded to whole minor units, a half away from zero, so that it matches every other conversion in the app.
23. As the user, I want an exchange with neither `=` nor `rate:` to stay unsaved with the reason, so that the app never invents what arrived.
24. As the user, I want `=` and `rate:` together on one line refused, so that two facts cannot disagree.
25. As the user, I want `rate:` refused on an exchange where neither wallet holds the main currency, and to be told to type what arrived with `=`, so that the rate has one meaning.
26. As the user, I want `=` or `rate:` on a transfer between two wallets of one currency refused with the reason, so that both sides are always equal.
27. As the user, I want to see the rate of an exchange worked out from its two amounts, so that I can check it against what I was told.
28. As the user, I want the app to offer "make this the current rate" after I save an exchange, so that my rate list follows the rate I really got.
29. As the user, I want that offer only when the rate differs from the one my list has for that day, so that I am not asked for nothing.
30. As the user, I want accepting the offer to add a rate that starts on the transfer's date, so that later lines take it.
31. As the user, I want to ignore the offer with no key press, so that it never blocks typing.
32. As the user, I want old transactions to keep their rates when I accept the offer, so that history does not change.

A fee

33. As the user, I want `fee:5` on a transfer to record 5 taken by the bank, so that the cost is counted.
34. As the user, I want the fee saved as an expense in the built-in category Commission on the from wallet, so that reports see it as any expense.
35. As the user, I want the fee read in the from wallet's currency, so that it is what left that wallet.
36. As the user, I want `fee:` on a line that is no transfer refused, with a hint to use `/commission`, so that I know where a fee paid elsewhere goes.
37. As the user, I want to add a fee to a saved transfer, so that I can record it when I notice it later.
38. As the user, I want to change a fee's amount without changing the transfer, so that a wrong fee is a small fix.
39. As the user, I want to remove a fee and keep the transfer, so that a fee typed by mistake goes alone.
40. As the user, I want the fee's date and wallet to follow the transfer, so that the three rows never drift apart.
41. As the user, I want `/commission 5` to record a fee paid elsewhere as an ordinary expense, so that Commission is also mine to pick.

Seeing a transfer

42. As the user, I want a transfer as one row in the day card, with both wallets and both amounts, so that the list reads as what happened.
43. As the user, I want the fee shown on that same row, so that the transfer and its cost are one thing.
44. As the user, I want the transfer's tags and note on that row, so that I recognise it.
45. As the user, I want the transfer where its first row was entered in the day, so that the day keeps entering order.
46. As the user, I want a list filtered to one wallet to show that wallet's half, so that the list explains that wallet's balance.
47. As the user, I want the from wallet's list to show the fee with its half, so that the list adds up to the balance.
48. As the user, I want a transfer left out of inflow, outflow and the day total when all wallets are shown, so that moving money never looks like earning or spending.
49. As the user, I want the fee counted in outflow and in the day total, so that it is a cost.
50. As the user, I want a wallet's half counted in the totals of a list filtered to that wallet, so that they match what entered and left it.
51. As the user, I want a transfer as one row in the grid after I enter it, showing both wallets, both amounts and the fee, so that I can check and fix it where I typed it.
52. As the user, I want the "stored" part of that row to show both signed amounts with their currencies, so that I see what is kept.
53. As the user, I want the details of a transfer to open from either half, so that there is one place to fix it.
54. As the user, I want the details to show From, To, Amount out, Amount in, Rate, Fee, Tags, Date and Note, so that every fact has its row.

Fixing and deleting a transfer

55. As the user, I want a changed date to change both halves and the fee, so that they stay on one day.
56. As the user, I want a changed note to change both halves, so that they say the same.
57. As the user, I want changed tags to change both halves, so that a tag filter finds both.
58. As the user, I want a changed amount on a same-currency transfer to change both halves, so that they stay equal.
59. As the user, I want to change the amount out and the amount in of an exchange each on its own, so that I can fix either number.
60. As the user, I want the shown rate to follow after I change either amount of an exchange, so that it is always read from the amounts.
61. As the user, I want to change the from or the to wallet to another wallet of the same currency, so that picking the wrong card is a small fix.
62. As the user, I want a change to a wallet of another currency, or to the wallet of the other half, refused with the reason, so that the amounts cannot become wrong silently.
63. As the user, I want a category, item, person, event, shop, quantity, discount, period, original amount, refund mark or "to finish" mark refused on a half and on a fee, so that a transfer stays a transfer.
64. As the user, I want deleting a transfer to delete both halves and the fee, so that nothing is left behind.
65. As the user, I want one undo to bring all of it back, so that a wrong delete costs nothing.
66. As the user, I want the delete key on the transfer's row in the list and in the grid to do this, so that it works as for any row.
67. As the user, I want a transfer refused while a receipt is open, with the reason, so that a receipt holds only what was bought.
68. As the user, I want "add to the open receipt" refused for a transfer and for its fee, so that neither can become a line later.
69. As the user, I want "Repeat the last row" to do nothing on a transfer row, so that a transfer is never copied into a half-made line.

Balances

70. As the user, I want the total of all wallets unchanged after a same-currency transfer with no fee, so that moving money never changes what I have.
71. As the user, I want the from wallet lower by the amount and the fee, and the to wallet higher by what arrived, so that each balance is right.
72. As the user, I want both halves to lock their wallets' currencies, so that a wallet with a transfer is a wallet with a transaction.

The built-in categories

73. As the user, I want Transfer and Commission to exist in every database, new and old, so that transfers work without setup.
74. As the user, I want Commission among the category suggestions, so that I can pick it by hand.
75. As the user, I want Transfer left out of the category suggestions, so that I never put an ordinary line in it.
76. As the user, I want the built-in categories shown on the Categories page as "Built in", with nothing to do to them, so that I know they exist and cannot break them.
77. As the user, I want rename, move, merge, archive and delete refused for a built-in category, so that the app's own categories stay whole.
78. As the user, I want a category of mine refused the names Transfer and Commission, so that `/commission` means one thing.

The original amount

79. As the user, I want `orig:50usd` on a line to record that the price was named as 50 USD, so that the gift paid as 900 TMT keeps its price.
80. As the user, I want the currency read without regard to capitals, so that `usd` and `USD` are the same.
81. As the user, I want the original amount read with that currency's decimals, so that `orig:50.5usd` is 50.50 USD.
82. As the user, I want `orig:` with no currency, or with a currency the app does not know, marked as unreadable with the reason, so that a number is never stored without its currency.
83. As the user, I want `orig:` in the wallet's own currency refused, so that it is only used when the two differ.
84. As the user, I want the original amount to leave the paid amount and the rate as they are, so that it is only a fact beside them.
85. As the user, I want the original amount shown in "Reads as", in the details and on the row in the day card, so that I can see it later.
86. As the user, I want to add, change and clear it in the More field and in the details, so that I can fix it after saving.
87. As the user, I want the original amount on a receipt line too, so that one line of a receipt can carry it.

The rate of one transaction

88. As the user, I want `rate:19.5` on a line to store 19.5 as that transaction's rate, so that the line converts with the rate I really got.
89. As the user, I want that to change no other transaction and no entry in my rate list, so that it is this line only.
90. As the user, I want `rate:` on a line in a main currency wallet refused with the reason, so that its rate stays 1.
91. As the user, I want a rate of zero, below zero or not a number refused, so that a total never breaks.
92. As the user, I want the rate shown in "Reads as" and in the details of every transaction in another currency, so that I know what it converts with.
93. As the user, I want to change the rate of a saved transaction in its details and in the More field, so that I can correct it later.
94. As the user, I want the More field to show `rate:` only when it differs from my list's rate for that day, so that ordinary rows stay clean.
95. As the user, I want a rate I typed kept when I change the transaction's date, so that fixing the day does not undo it.
96. As the user, I want a rate that came from my list to follow the list when I change the date, so that it works as today.
97. As the user, I want the rate taken again when the transaction moves to a wallet of another currency, so that a rate never belongs to the wrong currency.
98. As the user, I want clearing the rate to put back my list's rate for that day, so that I can undo my change.
99. As the user, I want a typed rate to let me save a line on a day my list has no rate for, so that the line is not blocked.

A refund

100. As the user, I want `!refund` on a line to mark it as money back, so that returned goods lower what the category cost.
101. As the user, I want a refund to raise the wallet's balance, so that the money is where it is.
102. As the user, I want a refund in the same expense category as the purchase, so that the category's total goes down.
103. As the user, I want `!refund` refused with an income category, with the reason, so that a refund is always of spending.
104. As the user, I want `!refund` refused on a line with no category, with the reason, so that a refund always lowers a category.
105. As the user, I want `!refund` to work with a category filled in from the item, so that `juice x1 item 12 !refund` is enough.
106. As the user, I want `!refund` on a receipt line, so that the example receipt of the feature scope can be typed as written.
107. As the user, I want a refund line to lower the sum of its receipt in the total check, so that the slip matches the paper.
108. As the user, I want a receipt discount to leave refund lines as they are, so that money back is never discounted.
109. As the user, I want a refund shown with a plus amount and the word "refund" in the grid's stored part and in the day card, so that I can tell it from income.
110. As the user, I want to set and clear the refund mark in the More field and in the details, so that I can fix it after saving.
111. As the user, I want a refund to stay a refund when I change its amount, wallet, date or its category to another expense category, so that the mark is not lost by another edit.
112. As the user, I want a change of a refund's category to an income category, or to none, refused with the reason, so that the mark never disappears silently.
113. As the user, I want a refund with a quantity, an item and a price before discount to keep them, so that I can say what came back.
114. As the user, I want refunds left out of the last-price hint, so that money back is not a price.
115. As the user, I want a refund in Commission allowed, so that a fee given back can be recorded.

A period

116. As the user, I want `period:2026-10` on a line to say which month the money is for, so that October's salary paid in December is October's.
117. As the user, I want `period:2026-06..2026-11` for several months, so that a fee paid for half a year says so.
118. As the user, I want a period whose last month is before its first refused with the reason, so that a period is never backwards.
119. As the user, I want anything but months after `period:` marked as unreadable with an example, so that I learn the form.
120. As the user, I want a period on income and on expense lines, on single lines and on receipt lines, so that any transaction can have one.
121. As the user, I want the period shown in "Reads as", in the details and on the row in the day card, so that I can see it later.
122. As the user, I want to add, change and clear the period in the More field and in the details, so that I can fix it after saving.
123. As the user, I want the transaction to stay in the month of its date in every total, so that a period changes no sum.

Everywhere

124. As the user, I want the six words no longer answered with "comes in milestone 8", so that the quick line reads everything the feature scope lists except a debt.
125. As the user, I want every example single line of the feature scope to read as written, except `/debt`, so that the documents and the app agree.
126. As the user, I want every example receipt line of the feature scope to read as written, so that the last one, with `!refund`, works too.
127. As the user, I want a saved transaction written back as a quick line to include its refund mark, period, original amount and typed rate, and a transfer written back as a transfer, so that what I read is what I could type.
128. As the user, I want all of this to work offline and to be there after a restart, so that it is as safe as every other line.
129. As the user, I want to do all of it by keyboard, so that the evening stays fast.

## Implementation Decisions

### Tables

- `transactions` gets five optional columns, exactly as the milestone lists them: `transfer_id` (text), `original_amount` (integer), `original_currency` (text), `period_start` (text) and `period_end` (text). An index on `transfer_id`.
- `transfer_id` has no table behind it. It is a random id shared by the two halves and the fee (ADR 0002).
- `original_amount` is whole minor units of `original_currency`, signed like `amount` (ADR 0004).
- `period_start` and `period_end` are months as `2026-10`. Both are filled or both empty. For one month they are equal.
- No refund column: a refund is a plus amount in an expense category (ADR 0004).
- No "rate was typed" column: see "The rate of one transaction".
- One new migration inserts the two **Built-in categories** with fixed ids: `transfer` (named Transfer, no kind) and `commission` (named Commission, kind `expense`). Each gets an icon and a colour from the app's sets. It runs on a new database and on an existing one. No stored transaction changes.
- The category `kind` becomes "expense, income or empty" in the code's types. Only Transfer has it empty in this milestone.
- The new columns are added to the released list in the schema test when this ships.

### What a row may hold (kept by the database layer)

Checked inside the write, with the existing integrity error. This is the table "What a row may hold, by kind" of the data model.

- **Transfer half:** category `transfer` and a `transfer_id`. Never an item, product, quantity, unit, size, shop, event, person, price before discount, period, original amount, receipt or "to finish" mark.
- **Fee:** category `commission` and a `transfer_id`. Never any of the above either, and no tags or note of its own.
- **Ordinary:** no `transfer_id`. It may be in Commission when picked by hand. It is never in Transfer.
- One transfer is exactly one half with a minus amount, one half with a plus amount, and at most one fee with a minus amount, all on one date. The two halves are in two different wallets. The fee is on the from wallet.
- Same currency on both wallets: the two amounts are equal and opposite.
- Both halves hold the same note and the same tags.
- A refund needs a category of kind `expense`. An income category never holds a minus amount (as today).
- An original amount has both its number and its currency, the number is not zero, and the currency is a known one other than the wallet's.
- A period has both months, and the last is not before the first.
- A rate is a number above zero. In a main currency wallet it is 1.

### Database functions: transfers

A new module for transfers in the database layer, beside the transactions module. It writes rows of `transactions`; there is no transfers entity to query on its own.

- **Add.** Takes the date, from wallet, to wallet, amount out, amount in (only for an exchange), an optional fee, tags and a note. It writes the two halves and the fee in one write, with one new `transfer_id`, and returns them. Each row takes the rate valid on the date for its wallet's currency, as any transaction does; the rate of the exchange is not stored and is read from the two amounts. The three rows get rising `created_at` values in the order out, in, fee.
- **Change.** Takes the `transfer_id` and any of: date, note, tags, amount out, amount in, from wallet, to wallet, fee. One write changes every row the rule needs: the date on all three; note and tags on both halves; the amount on both halves when they share a currency, and on one half otherwise; a wallet only to another active wallet of the same currency that is not the other half's wallet (the from wallet takes the fee with it). A fee amount that is given and none stored adds the fee row; a fee of nothing deletes it; otherwise it changes the amount.
- **Delete** removes the halves, the fee and their tag links, and returns what the restore needs. **Restore** puts them back as they were, unless a wallet or tag has gone or a wallet is archived since, as the restore of a transaction does.
- The ordinary change of a transaction, given the id of a half or a fee, is refused for every field: the transfer is changed through its own function. The ordinary delete, given a half or a fee, is refused too. Adding a half or a fee to a receipt is refused.
- The built-in category `transfer` is refused on an ordinary draft and change. `commission` is accepted.

### Database functions: transactions

- The draft, the change and every row query carry the original amount and currency, the period, the refund mark, an optional rate, and (rows only) the `transfer_id`.
- **Sign.** The amount is plus for an income category, plus for an expense category with the refund mark, and minus otherwise. The price before discount and the original amount take the same sign. On a change that does not mention the refund mark, a row that is a refund stays one.
- **Refund refusals.** The mark with an income category or with no category is refused. A category change that would leave a refund in an income category or in none is refused.
- **Rate.** A draft with a rate stores it, and needs no entry in the rate list for that day. A change that gives a rate stores it; a change that gives "no rate" takes the one valid on the row's date. When the date changes and no rate is given, the row takes the rate valid on the new date only if its old rate was the one valid on the old date; a rate that differs was typed and is kept. A change to a wallet of another currency always takes the rate valid for the new currency; a change to a wallet of the same currency keeps the rate.
- **Totals.** The month query's rows are enough for the list to group a transfer and to leave it out of totals; no new stored value.
- The last-price query already leaves out plus amounts, so refunds take no part in the hint.

### Database functions: categories, receipts and rates

- **Categories.** Save, move, merge, archive and delete are refused for a built-in id. A user category cannot take the name of a built-in one, without regard to capitals. The query for the Categories page and the pickers returns the built-in rows too; which of them a screen shows is decided there by id.
- **Receipts.** The receipt discount leaves lines with a plus amount in an expense category out of the spread. The total check already sums signed amounts.
- **Rates.** No change. The offer after an exchange uses the existing "save a rate" function with the transfer's date as the start date.

### The quick-line reader

The reader stays one pure function. Its input gains the main currency. The six entries leave its list of later pieces, which is then empty and goes.

- **A transfer line** is a line with `>`. `>` and `=` are words of their own, with a space on each side, as the feature scope writes them. Its form: a `$` wallet, `>`, a `$` wallet, an amount, then optionally `=` and an amount or `rate:` and a number, `fee:` and an amount, `date:`, `#` tags, and last `;` and a note. The pieces after the two wallets may come in any order, except that the note is last and the amount after `=` follows it directly.
- The reading gains a transfer draft beside the transaction draft; a line gives one or the other, never both. The transfer draft holds the date, from wallet, to wallet, amount out, amount in, fee, tags and note.
- The fields of the reading gain the to wallet, the amount in, the rate of the exchange (worked out, for showing), the fee, the original amount and its currency, the typed rate, the refund mark and the period, each with where it comes from when that can differ.
- **Amounts of a transfer.** The amount is in the from wallet's currency, the one after `=` in the to wallet's, the fee in the from wallet's. With `rate:` and the main currency on one side, the amount in is the amount out times the rate when the to wallet holds the main currency, and divided by the rate when the from wallet does, rounded to whole minor units of the to wallet's currency with a half away from zero, by integer arithmetic on the digits of the rate as the money module already converts.
- **Refusals on a transfer line,** each marking its own piece with a reason: the same wallet twice; a wallet missing; an archived wallet; `=` or `rate:` between wallets of one currency; both `=` and `rate:`; `rate:` when neither wallet holds the main currency; an exchange with neither (this one as "cannot save", like a missing amount); any piece a transfer never has; an open receipt.
- **`fee:`** on a line with no `>` is unreadable, with a hint to `/commission`.
- **`/transfer`** is unreadable, with a hint to the `>` form. `/commission` reads as any category.
- **`orig:`** is a number glued to a three-letter currency code: `orig:50usd`. The number takes the decimals of that currency. No sum, no sign.
- **`rate:`** on a line with no `>` is a number above zero with `.` or `,` as the decimal mark. It is refused when the line's wallet holds the main currency.
- **`!refund`** is the whole word. Another word after `!` is unreadable. It is refused with an income category and with no category, typed or filled in.
- **`period:`** is `YYYY-MM` or `YYYY-MM..YYYY-MM`, with real months and the last not before the first.
- Each of the four is one per line, as the other single pieces are.
- **The draft** of an ordinary line gains the original amount and currency, the rate, the refund mark and the period.
- **Writing back.** A saved ordinary transaction written as a quick line adds `!refund`, `period:`, `orig:` and, when the rate differs from the list's rate for its date, `rate:`. A transfer is written as `$from > $to amount`, `= amount` for an exchange, `fee:`, tags, `date:` and the note. Read again, both give the same fields.

### Suggestions

- The category suggestions never offer Transfer. They offer Commission.
- Wallet suggestions work after `$` on both sides of `>`.
- Nothing is suggested for `orig:`, `rate:`, `period:`, `fee:` or `!refund`.

### "Reads as"

- An ordinary line gains rows for the original amount, the rate (only in a wallet of another currency, with "from your rates" or "typed"), the refund mark and the period.
- A transfer line shows its own set of rows: From, To, Amount out, Amount in, Rate, Fee, Tags, Date, Note. The amount in says "worked out" when it comes from `rate:`, and the rate says "worked out" when it comes from `=`.

### The offer to make a rate current

- After a transfer is added from the quick line, and after a change of either amount of a saved exchange, the app may show one message with one action: `1 USD = 19.5 TMT. Make it the current rate?`
- It shows only when one of the two wallets holds the main currency, the rate read from the two amounts differs from the rate the list has on the transfer's date (or the list has none), and the list has no rate for that currency that starts after the transfer's date.
- The rate offered is the main currency amount divided by the other amount, as a plain number.
- The action saves a rate for the other currency that starts on the transfer's date. A rate already starting that day is replaced, as the rate form does.
- The message is the one message place the undo message uses, which gains an action with its own label. It goes when the next message comes. It never takes the focus.
- It changes no stored transaction.

### The grid

- A transfer entered in the quick line joins the grid as **one row**, as the feature scope says. The row stands for the three stored rows.
- The item cell shows `Transfer` and `From → To`, and cannot be edited. The quantity cells, Per unit, Last, Category, People and Event are empty and passed over by the keys, as the Last cell is today.
- Amount is the amount out. Wallet is the from wallet. Tags and Note are the transfer's. The More cell holds `> $to`, `= amount in` for an exchange, `fee:` and `date:` when the day is not the one at the top, written as in the quick line; a missing `fee:` removes the fee.
- The stored part shows both signed amounts with their currencies and, when there is one, the fee.
- An edit of a cell goes through the transfer's change function, and a refusal stays in the cell with the reason, as today.
- A transfer row cannot be repeated, and an empty row cannot become a transfer. Delete on the row deletes the transfer.
- **The More cell of an ordinary row** also reads and writes `!refund`, `period:`, `orig:` and `rate:`. As with `was:` today, a missing word clears what it stands for: a missing `!refund` clears the mark, a missing `period:` or `orig:` clears it, and a missing `rate:` puts back the list's rate for the row's date. `rate:` is written only when the stored rate differs from that one. The cell's "only … go in More" reason lists the new words.
- The stored part of an ordinary row shows `refund` beside a refund's plus amount.

### The day cards

- The two halves and the fee of one transfer are one entry of the day, placed where the earliest of them is. The row shows the Transfer icon, `From → To`, the amount out and, for an exchange, the amount in, each in its own currency, then the fee, the tags and the note.
- In a list filtered to one wallet the entry is that wallet's half: `To Home Balance` with the minus amount, or `From Cash` with the plus amount. On the from wallet's list the fee stands on the same row.
- **Totals.** With all wallets shown, a transfer's halves are left out of the day total and of inflow, outflow and net; the fee counts as money out. With one wallet shown, that wallet's half and its fee count. A refund lowers outflow and is never inflow, as the feature scope says for reports; the month flows therefore need each row's category kind, not only its sign.
- The row is one stop for the keyboard. Enter opens the transfer's details.
- An ordinary row shows `refund` beside a refund's plus amount, and the period and the original amount among its small details.

### The details pane

- **A transfer** has its own set of rows: From, To, Amount out, Amount in (an exchange only), Rate (read-only, worked out from the two amounts), Fee, Tags, Date, Note. Its title is Transfer. It opens from the transfer's row whichever wallet filter is on. The "stored" column says, in words, which wallet lost and which gained how much.
- Fee: empty means no fee. Typing an amount adds or changes it; clearing it removes it.
- **An ordinary transaction** gains four rows: Refund (a mark, set and cleared as "to finish" is; not offered with an income category or none), Period (typed as after `period:`), Original amount (typed as a number and a currency code, with or without a space) and Rate (only in a wallet of another currency; clearing it puts back the list's rate). Each shows what is stored, in words.

### The Categories page

- Under the tabs' lists the page shows a "Built in" group with Transfer and Commission, each with its icon and one line saying what makes it. They cannot be chosen for the pane, moved, merged, archived or deleted, and are never offered as a parent or as a side of a merge.

### Keys and commands

- No new prefix key. A transfer is made only from the quick line.
- Delete and undo keep their keys and act on a whole transfer.

### Where the code lives

- Database layer: a new transfers module; the migration; changes to the transactions, categories and receipts modules and to the schema.
- Shared: the undo message gains an action with its own label. The money module gains reading an amount with its currency code, if the reader and the details both need it.
- Transactions feature: the reader, the cell values, the grid rows, the day entries and cards, the month flows, the details, "Reads as", and the utilities that enter a line, delete and undo.
- Categories feature: the "Built in" group.

## Testing Decisions

A good test checks what the user or the next milestone can rely on: this line reads as this transfer; after this change to one half, the other half holds this; after this delete and undo, these three rows are back. It does not check which SQL ran, how components are split, or that a function was called.

The seams are the ones milestones 4 to 7 use. No new seam.

1. **Database functions on real SQLite (main seam).** Prior art: the transactions, receipts, categories and rates tests on the in-memory test database, and the migrations and schema tests. Covered:
   - the two built-in categories exist after the migrations run on an empty database and on one at the previous version; rename, move, merge, archive and delete of each refused; their names refused for a user category
   - adding a transfer: two halves and a fee with one `transfer_id`, the signs, the wallets, the category of each, the same tags on both halves and none on the fee; the done-when line `$usd > $cash 100 = 1950 fee:5` as its draft
   - each refusal: the same wallet twice, an archived wallet, unequal amounts in one currency, a missing amount in for an exchange, a zero amount
   - changing the date, the amount and the note on a transfer changes the other half (and the date of the fee); tags on both; an exchange's amounts each alone; a wallet change within one currency, and its refusals
   - a fee added to, changed on and removed from a saved transfer; the fee following the from wallet
   - deleting a transfer removes the halves, the fee and the tag links; the restore brings back exactly those rows; a restore refused when a wallet has gone
   - the ordinary change and delete refused for a half and for a fee; `transfer` refused as the category of an ordinary transaction; a half and a fee refused as a receipt line
   - the total of all wallet balances unchanged by a same-currency transfer with no fee; each wallet's balance after an exchange with a fee
   - a refund: a plus amount in an expense category, the wallet's balance higher; refused with an income category and with none; kept through a change of amount, date, wallet and expense category; the category change to income refused; a price before discount with the refund's sign
   - the receipt discount leaving a refund line unchanged
   - the original amount stored with the sign of the amount and turned with it; each refusal
   - the period stored for one month and for several; each refusal
   - a typed rate stored on that row only; refused in a main currency wallet; a typed rate saved on a day with no rate in the list; kept through a date change; a list rate following a date change; the rate retaken on a move to another currency; cleared back to the list's rate
   - the released columns in the schema test
2. **Pure functions.** Prior art: the quick-line reader, cell value, grid rows, day entries, day cards, month flows and details tests.
   - **The reader, test-first:** every transfer form of "Debt and transfer"; the amount in from `rate:` in both directions, with rounding at a half; each refusal with its reason and the piece it marks; a transfer with an open receipt; `fee:` and `=` without `>`; `orig:` with each currency's decimals and each refusal; `rate:`; `!refund` with a typed, a filled and no category, and with an income one; both period forms and each refusal; every example single line of the feature scope except `/debt`, and every example receipt line; write-back of an ordinary transaction and of a transfer read again to the same fields
   - the More cell reading and writing the four new words, with a missing word clearing its value; the More cell and the other cells of a transfer row
   - day entries: three rows becoming one entry, its place in the day, one wallet's half, the stops for the keyboard
   - day totals and month flows: a transfer left out with all wallets, a half counted with one wallet, the fee counted
   - when the offer of a rate shows and the rate it offers
   - the details' "stored" words for the new rows
3. **The pages, rendered with the database functions replaced.** Prior art: the Transactions page and Categories page tests, with the commands and the shortcut listener mounted. Covered:
   - Transactions: typing a transfer and seeing "Reads as"; Enter adding one row to the grid and one to the day card; the offer of a rate and taking it; a transfer refused while a receipt is open; the transfer's details edited by keyboard, with a refused wallet; the fee added and cleared; delete and undo of a transfer from the list and from the grid; a line with `!refund`, `period:`, `orig:` and `rate:` and its rows in the details; the More cell with the new words; the list filtered to one wallet
   - Categories: the "Built in" group, which offers nothing
4. **One end-to-end test, offline and by keyboard only.** Prior art: the milestone 4 to 7 flows. Enter `$usd > $cash 100 = 1950 fee:5`, see one row and the three balances on the Wallets page, take the offered rate and see it in Settings, enter a refund and see the wallet's balance rise, restart the browser, change the transfer's date in its details and see one row on the new day, delete it and undo.

Stories: the day card (a same-currency transfer, an exchange with a fee, one wallet's half, a refund, a row with a period and an original amount), the batch grid (a transfer row, a refund row, a refused More cell), "Reads as" (a transfer, an exchange from `rate:`, an ordinary line with the four new rows), the details pane (a transfer, an exchange with a fee, an ordinary transaction with the four rows), the message with an action, and the Categories page's "Built in" group.

## Out of Scope

- Debts and `/debt`, and the original amount of a repayment (milestone 9). The Debt and Correction built-in categories come with them.
- Filtering or reporting by period, and any report (milestones 10 and 14). A period changes no total here.
- Search, and changing many transactions at once (milestone 10).
- Recurring entries (later versions).
- A transfer with the from wallet left out (`> $home 520`), `>` or `=` glued to its neighbours, and making a transfer from an empty grid row.
- Changing a transfer into an exchange, or an exchange into a same-currency transfer, by changing a wallet. The user deletes it and types it again.
- `rate:` on an exchange between two wallets that both hold another currency than the main one.
- Storing the rate of an exchange on its halves, or converting a fee with it. Each row takes the list's rate for its date.
- Linking a refund to the purchase it returns.
- Short forms of a period (`period:10`) and season words.
- Fetching rates.
- A page or a list of transfers of its own.

## Further Notes

**Choices the planning documents leave open**, accepted by the user on 2026-12-22:

1. `date:` is allowed on a transfer line, although the feature scope says "only tags and a note may follow". A transfer has a date, and every single line can set its own.
2. `rate:` on an exchange always means main currency per one unit of the other currency, in both directions, and is refused when neither wallet holds the main currency.
3. Each half and the fee store the list's rate for their date. The exchange's own rate is only read from the two amounts, as ADR 0002 says.
4. The offer of a rate uses the transfer's date as the start date and is not made when a later rate exists.
5. A wallet of a saved transfer can change only to another wallet of the same currency.
6. With all wallets shown, the day total and the inflow and outflow leave transfers out. With one wallet shown, its half counts.
7. In the grid a transfer is one row in the same columns, with `From → To` in the item cell and `> $to = … fee:…` in More. It has no layout of its own.
8. The built-in categories are shown on the Categories page as a read-only "Built in" group, as the measures are on the Units tab.
9. `!refund` needs a category. A refund with no category is refused, and so is taking the category away from one.
10. A receipt discount leaves refund lines out.
11. A typed rate is told from a list rate by comparing it with the list's rate for the row's date, with no column for it. A typed rate equal to the list's is therefore treated as the list's.
12. A period is only `YYYY-MM` or `YYYY-MM..YYYY-MM`.
13. `orig:` is refused in the wallet's own currency, and takes no part in any total in this milestone.
14. `>` and `=` stand between spaces.

**The prototype** is in the worktree `money-tale/.claude/worktrees/agent-a30be6c9e1acf70ac` (branch `worktree-agent-a30be6c9e1acf70ac`, not committed): run `pnpm prototype:transfers` there and open `/prototype-transfers?variant=A&show=add`. The user chose variant A, "Same columns", on 2026-12-23: a transfer looks like the transactions it is made of, in the grid's existing columns and as one line in the day card, and the money details are muted words in the row's small details. B (a transfer row with its own cells, chips for the money details) and C (two wallet cards with an arrow) were not chosen, as too far from how transactions look today. Its code is not to be copied: it has no tests, storage, reader or keys.

**Settled with variant A**, accepted by the user on 2026-12-23. Where these differ from the sections above, these win:

1. The details of a transaction with an original amount show the implied rate read-only, worked out from the paid and the original amount (`1 USD = 18 TMT` for 900 TMT priced at 50 USD). Nothing is stored for it, and the original amount and the transaction's rate are never worked out from each other.
2. In the grid, the transfer row keeps the existing columns, but its `Transfer` and `From → To` span the item cell and the empty quantity cells up to Last, so both wallets can be read. The stored part writes the amount out and the amount in on two lines, with the fee after them.
3. In the day card, a same-currency transfer shows one plain amount with no sign and no income or expense colour (`520.00 TMT`). An exchange shows both signed amounts.
4. A period is written for reading as `Oct 2026` and `Jun – Nov 2026` in the day card and in the details' shown value. It is still typed, and written back as a quick line, as `2026-10` and `2026-06..2026-11`.
5. The offer of a rate also says the list's rate when there is one: `1 USD = 19.5 TMT (your rate: 19.2). Make it the current rate?`

**Settled while building**, by the agent that ran the tickets, on 2026-12-23, not yet confirmed by the user. Where these differ from the sections above, these win:

1. The rows of the month query carry the other half's wallet and amount, so that a list filtered to one wallet can name it.
2. Details open when a row is chosen, not on Enter. Until ticket 10, a chosen transfer row is marked and can be deleted (ticket 09), and the pane shows no editable details for it.
3. The page loads the rates it needs to know the list's rate on a row's own date, not only the rates valid today.
4. The offer of a rate is taken with the key that acts on the message today (prefix, then `u`), and the message shows that key with the action's own label. When a transfer of another day also gives "Saved on …", one message says both and keeps the offer.
5. The "Built in" group is a component of its own with a story, and its rows are not buttons.
6. A receipt discount never changes a refund line. A percent is taken from the sum of the other lines, which a refund does not lower. A typed paid total is the total on the paper, refund lines included: the discount is the sum of all lines, lowered by the refunds, less the typed total, and is spread over the other lines only, so that the total check then shows the typed total. Lines in an income category work as before.
7. A change of wallet to the currency of a stored original amount is refused with the reason, on a single line and through the header of a receipt. The original amount never disappears silently.
8. A database that already has a user category named Transfer or Commission keeps it as it is. Where a name is looked up, the built-in one wins, so `/commission` means one thing.
9. With the new Rate row in the details, the Wallet row no longer says the rate.

**Done-when lines and where they are proven:** "two halves and a fee, shown as one row" in the transfers database tests and the day entries tests; "changing the date, amount or note on one half" and "deleting one deletes both and the fee" in the transfers database tests; "equal amounts on both sides" and "the total of all wallets does not change" in the transfers database tests; "offers to make its rate the current one" in the offer's pure tests and the page test; "refused inside an open receipt" in the reader tests and the receipts database tests; "`!refund` is refused with an income category, and a refund raises the wallet's balance" in the reader and transactions database tests; "`rate:19.5` on one line changes that line only" in the transactions database tests.

**When this ships:** tick the boxes in `docs/milestones/08-transfers-and-money-details.md` and check its common list in `docs/milestones/README.md`. Add the five columns to the released list in the schema test. In the feature scope, say that `date:` may follow on a transfer, that a refund needs a category, and what `rate:` means on an exchange. The data model's `kind` line for categories already says it is empty for Transfer.
