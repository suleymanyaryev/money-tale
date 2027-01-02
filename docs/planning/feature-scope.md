# Feature scope

What Money Tale does, feature by feature, and which features are in version 1.

- This document says what the app does for the user. It names no screens, components or libraries, and no shortcut keys except where the key is the decision.
- Tables and columns are in `docs/planning/data-model.md`. The build order is in `docs/milestones/`.
- Words in **bold** are defined in `GLOSSARY.md`. Reasons for the hard-to-reverse choices are in `docs/adr/`.
- "I" in a user story is the one user of the app.

## Version 1

Version 1 is the smallest app that replaces MoneyLover every day.

Its test: an evening with 4 long receipts takes about 15 minutes, not 1 to 1.5 hours.

| In version 1 | Later versions |
|---|---|
| Wallets, currencies and the user's own rates | Sync between devices |
| Categories, items, products, people, events, tags, shops | Phone quick add and scanning on the phone |
| Transactions, receipts, refunds, discounts, periods | Event budgets and event pages |
| Transfers with fees, debts, corrections | Monthly budgets |
| Entering by keyboard: the grid and the quick line | Recurring entries |
| Search, edit, delete, change many at once | Automatic backup in the web app, a password on the backup |
| Price history | Saved reports and the other report extras |
| Reports | The iOS and Android apps |
| Backup, restore, CSV export | |
| Profiles, each with an optional password | |
| Receipt scanning (built after every other recording feature) | |
| MoneyLover import (built last) | |

The app shell (works offline, installs, light and dark theme) is already built. So is the first version of the **Desktop app**, which is not part of version 1 (see [Other apps and the server](#other-apps-and-the-server)). The one part of version 1 that is built for the desktop app is the on-device reader of [Receipt scanning](#receipt-scanning).

## How the app is used

The laptop is the main device. Recording happens once a day, in the evening.

1. I open the app. It shows the day I last worked on, that day's entries, each wallet's balance, and the cursor ready for a new line.
2. For each paper receipt I start a receipt, set its date, wallet, shop and tags once, and type one line per bought thing. Or I scan the receipt and check the proposed lines.
3. I add what I remember without a receipt as single lines: a taxi, a salary, money given to someone.
4. I add the money I moved between wallets as transfers.
5. I count the wallets I want to check and type the real amounts. The app offers a correction for each difference.
6. The app offers a backup when the last one is old.

Everything in these steps is done by keyboard.

## The parts of a transaction

Every kind of information has its own field. The **Note** is free text and never holds structure.

| Field | Per transaction | Example |
|---|---|---|
| Date | exactly one, no time of day | 2026-12-18 |
| Wallet | exactly one | Home Balance |
| Amount | exactly one, the amount really paid | 11.64 |
| **Category** | exactly one (none while "to finish") | Pharmacy |
| **Item** | at most one | Potato |
| **Product** | at most one, always under its item | Persil 3kg |
| Quantity, **Unit**, **Size** | optional | 2 pack (40 item) |
| **Person** | any number | Father, Guests |
| **Event** | at most one | Ramadan 2026 |
| **Tag** | any number | home-ag, bribe |
| **Shop** | at most one; one per receipt | Ak gaya |
| **Note** | free text | paid at the door |
| Price before discount | optional | 25 |
| **Refund** mark | optional, expense categories only | |
| **Period** | optional first and last month | 2026-10 |
| **Original amount** and currency | optional | 50 USD |
| **Rate** to the main currency | kept on every transaction | 19.5 |
| "To finish" mark | optional | |
| **Printed text** | set by a scan | KARTOSKA 1KG |

Rules:

- A transaction is one amount, one category and at most one item. It never has item lines inside it. What MoneyLover kept as a list in the note becomes separate transactions.
- A list written in a note is plain text. Reports ignore it.
- The category gives the direction: an expense category is money out, an income category is money in. A minus sign is never typed, except for a debt.
- Within a day, the transaction entered last is first. The lines of a receipt keep their order.
- To be saved, a transaction needs a date, a wallet and an amount. With no category it is saved and marked "to finish", and counts as money out until it gets a category.
- The "to finish" mark can also be set by hand on a complete line, for example for a guessed amount. It can be cleared only once the line has a category.

## Wallets

Stories:

- I can add a wallet with a name, a currency and an opening balance.
- I can see each wallet's balance and the total of all wallets in the main currency.
- I can order the wallets in the list.
- I can archive a wallet I no longer use and bring it back later.

Rules:

- There are no wallet kinds (cash, bank card, savings). `Home Balance` is an ordinary wallet.
- The currency is locked once the wallet has a transaction.
- The opening balance is the money in the wallet before its first transaction. It is not a transaction and not income.
- A wallet's balance is its opening balance plus all its transactions. It is worked out, never stored.
- A negative balance is allowed and shown in red.
- A wallet can be archived only at zero balance. It leaves the pickers and keeps its history.
- A wallet can be deleted only when it has no transactions.

## Currencies and rates

Stories:

- I choose the **Main currency** when I first start the app, or bring it with a backup that I restore there.
- I can keep my own **Rate** for each other currency, each with a start date.
- I can pay from a wallet in another currency as one transaction in that wallet's currency.
- I can record the amount a price was named in when it differs from what left the wallet (a gift paid as 900 TMT that was priced at $50).
- I can change the rate on one transaction.

Rules:

- The main currency is locked once any transaction exists.
- Rates are never fetched. The official rate is far from the rate the user really gets.
- A new transaction takes the rate valid on its date, unless another one is typed on it. It keeps that rate; changing a rate later never changes old transactions.
- A rate typed on a transaction stays when its date changes, also when it equals mine for that date. One from my list follows the new date. Clearing a typed rate takes mine for the date again, and so does moving the transaction to a wallet of another currency.
- Saving an exchange transfer offers to make its rate the current one.
- An original amount is never in the wallet's own currency. A wallet with the currency of a stored original amount is refused, also when it comes from a receipt header.
- Reports convert each transaction with its own stored rate. The total of all wallet balances, and the debt totals, use today's rate. The report's total at the end of a past month uses the rate valid on that day.

## Categories

Stories:

- I start with a ready list of categories and can change all of it.
- I can add, rename, move, merge, archive and delete categories on the categories page.
- I can give every category an icon, and every top-level category a colour.

Rules:

- Every category is an expense category or an income category (**Category kind**). The kind is chosen at creation and can change only while the category has no transactions.
- Two levels, no more. A child has the kind of its parent. A transaction may sit on a parent directly, and reports add the children into the parent.
- The colour belongs to the top-level category; its children share it.
- There is no hand-made order. The picker ranks by what is typed and by how often a category is used. The categories page and reports sort by name or amount.
- No category is named after a person. Father's medicine is category Pharmacy, person Father.
- Add: only on the categories page, never while typing a line. A name is used once under the same parent, and once among top-level categories of the same kind. A name has no `/` in it, and no category is named Expense or Income: both are kept for the paths below.
- Move: a child can go to another parent of the same kind or become top-level. A category with children cannot become a child.
- Merge: same kind only. Every transaction moves to the kept category.
- Archive: hidden from the picker, kept on old transactions and in reports. Archiving a parent archives its children.
- Delete: only with no transactions and no children.

**Built-in categories** sit outside the tree and cannot be renamed, moved, merged, archived or deleted:

| Built-in | Made by | Counts as |
|---|---|---|
| Transfer | a transfer | neither income nor expense |
| Debt | a debt transaction | neither income nor expense |
| Correction | "count the wallet" | its own line in reports |
| Commission | the fee of a transfer, or picked by hand for a fee paid elsewhere | expense |

**Categories of one name.** The same name may stand under two parents, or among the top-level categories of both kinds. Where a category is typed (the quick line, a cell of the grid, the details), such a category is written with what tells it apart, as a path:

- A child goes by its parent: `/Food/Other`.
- A top-level category goes by its kind: `/expense/Other`, `/income/Other`.
- When that still reads as another category's path, a child gets its kind in front: `/income/Income/Other`.

The name alone is never guessed. It is refused, and the reason lists the paths. The suggestions show each with its parent or kind, and taking one writes its path. Only active categories count: an archived one of the same name changes nothing. In the list and the grid such a child shows its parent after its name, as "Other · Food".

No other category can take the name of a built-in one. One that had such a name before the built-in one existed keeps it, and the name then means the built-in one wherever it is typed.

Starting list:

| Group | Categories |
|---|---|
| Food & drink | Fruits & veggies; Dairy, breakfast & eggs; Meat, poultry & fish; Bread; Water; Other foods; Snacks, drinks & junk food; Takeaway; Restaurants & cafe |
| Home | Cleaning & hygiene; Household goods; Furniture; Appliances; Repairs; Services; Others |
| Fees & charges | Electricity bill; Water bill; TV; Internet; Phone; Subscriptions; Documentation |
| Transport | Bus; Taxi; Airplane; Train |
| Personal care & shopping | Clothing; Barbershop; Personal care; Electronics; Accessories; Others |
| Health & fitness | Pharmacy; Sports; Doctor & tests |
| Family & friends | Children & babies; Family support; Friends |
| Gifts & donations | Gift; Charity; Birthday; Marriage; Others |
| Earnings | Salary; Project; Interest; Cashback; Service fees; Selling; Gifts received; From family; Others |

## Items, products and quantity

Stories:

- I can say what a transaction bought by picking an **Item** (Potato) or an exact **Product** (Persil 3kg) in one field.
- I can record how much I bought: a quantity, a **Unit** and the **Size** of one unit.
- I can type the quantity and the price per unit and let the app work out the amount.
- When I pick an item or product, the app fills in what I used with it last time and shows the last price as a hint.
- I can add, rename, merge and delete items and products on the Items page, and move a product to another item.

Rules:

- The item list is separate from the categories and grows as the user types. An item may have one parent item, one level only (Cheese > Labneh cheese).
- A product has a name, belongs to exactly one item, and remembers its usual unit and size. The brand is part of the name. Products and items share one set of names, because they are typed in one field: no two products, and no product and item, have the same name. There is no brand list, barcode or shop article number.
- A transaction with a product always has that product's item. Bazaar goods have an item and no product.
- Quantity, unit and size are all optional and empty by default. The quantity may have decimals.
- Units are of two kinds:
  - Measures, built in and fixed: `kg`, `g`, `l`, `ml`, `m`, `m2`. The app converts between measures of the same kind.
  - Counted units, a list the user grows: `item`, `pack`, `bottle`, `can`, `tetrapack`, `bar`, `bunch`, `pair`. None is there from the start. They can be renamed and merged, never into a measure, and deleted when no transaction and no product uses them.
- The size says how much is inside one counted unit: "2 packs of 40" is quantity 2, unit pack, size 40 item. It needs a counted unit, never a measure, and always has a number and a unit of its own.
- The price per unit is never stored. It is the paid amount divided by the quantity.
- A transaction may have a quantity and no item (3 taxi rides). It takes no part in price history.
- Picking an item fills the category and unit last used with it. Picking a product fills its item, the category, the unit and the size. Neither fills the amount, and on a saved transaction neither fills the category. A unit and size are stored only with a quantity.
- A typed unit that is the product's usual one takes the product's usual size, unless a size is typed too. This holds in the quick line and for the first quantity of a row. Editing a quantity that is there never fills a size, so a size can be removed.
- A product with no usual unit takes the unit and size of the first line where they are typed, not filled in. After that they change only on the Items page.
- The hint is the last price per unit at the current shop when there is one, otherwise the last price anywhere, with the shop and date it comes from. It uses only purchases in a comparable unit. A product is compared only with its own purchases, and an item with its purchases that have no product. For a counted unit the app proposes quantity times last price, which the user accepts or types over. It is never saved unless accepted.
- Each transaction stores its own quantity, unit and size. Changing a product's usual unit and size never changes old transactions.
- Moving a product to another item moves every transaction of it. Merging two products or two items keeps one and moves all transactions to it. An item or product can be deleted only when no transaction uses it, and an item only when it has no products.
- An item can be added on the Items page before any transaction uses it, also under a parent item.
- Products are added and tidied on the Items page, in the pane of their item: rename, change the usual unit and size, move, merge and delete. A counted unit that does not exist yet can be made there too, from the product's unit cell. Counted units are tidied on the Lists page, in the Units tab, which also shows the measures as built in.

## People, events, tags and shops

Stories:

- I can say who a transaction is for or from by picking one or more people.
- I can put a transaction under one **Event**, such as Ramadan 2026.
- I can add tags for what no other field says, such as `home-ag`.
- I can say where I bought something by picking a **Shop**.
- I pick each of these from suggestions, so I do not make spelling variants.
- I can rename and merge entries in each list.

Rules:

- **Person** is one list for "for whom" on an expense, "from whom" on an income, and debts. An entry may be a single person, a group (Guests, Sisters) or an organisation (an employer).
- An **Event** has a name and an optional start date and end date, each on its own, so an event that has started can have no end yet. The end is never before the start. Version 1 has the event list, the event field and filtering by event. Event budgets and an event page are later.
- **Tags** are flat, with no parent. A tag should not repeat the category, item, person, event or shop; this is advice to the user, and the app does not refuse such a tag.
- The home (`home-ag`, `home-dz`) is a plain tag, set once for a whole receipt.
- A **Shop** is a name only. Two branches are two shops only if the user names them so.
- While entering, a new item, person, event, tag or shop is created by keeping its name, or by choosing "Create ..." in the suggestions. A product or a counted unit is created there only by "Create ...", and "Create product ..." also asks for its item. Items and products can also be added on the Items page, and a counted unit made there with "Create unit ..." under a product's unit cell.
- A merge moves every transaction to the kept entry. An entry can be deleted only when nothing uses it.

## Receipts

Stories:

- I can group the lines of one purchase in a **Receipt** and set its date, wallet, shop, tags, people and event once.
- I can change one line's wallet, tags, people or event without changing the others.
- I can type the printed total and see the difference from the sum of my lines.
- I can type a discount once for the whole receipt.
- I can reopen a saved receipt to add a line or change what the lines share.
- I can take a line out of a receipt, or add a single transaction to one.

Rules:

- A receipt is optional and made only on purpose. A spend from memory is a single transaction with its own date, wallet and optional shop. A receipt of one line is never needed.
- The header holds date, wallet, shop, tags, people and event. The printed total and a note are optional.
- Every line stores its own values and is complete without the receipt.
- Date and shop are always the same on every line. Wallet, tags, people and event may differ on a line.
- Changing a header value changes every line that still had the old value.
- Lines keep the order on the paper.
- A line taken out becomes a single transaction and keeps its date, wallet and shop. A transaction added to a receipt takes the receipt's date and shop. A receipt with no lines left disappears.
- The total check compares the printed total with the sum of the paid amounts. A receipt can be closed while the two differ.
- A transaction stores the amount really paid and an optional price before discount. A receipt discount is typed as a percent or as the paid total; the app spreads it over the lines by their share and puts the rounding leftover on the largest line. A refund line is never changed by it: a percent is taken from the other lines, and a paid total is the total on the paper with the refunds in it.
- Balances and reports use the paid amount. The price before discount is for showing and for price history.
- A receipt is paid from one wallet. For a receipt paid from two wallets, or partly in another currency, the user transfers between the wallets first and enters the whole receipt on one wallet.
- A transfer or a debt transaction is never a receipt line.

## Refunds and periods

- A **Refund** is a transaction in the same expense category as the original, with the refund mark. It counts as money back and lowers that category's total. It is not linked to the original transaction. It always needs that category: a refund with none is refused.
- A **Period** is an optional first and last month on any transaction, for a salary, fee or bill paid for other months than its date. A report can filter by it.

## Moving by keyboard

- Every **Page** is split into numbered **Panes**. One pane is always the active one. A border marks it while two or more panes can take the keyboard.
- The **Prefix** is `Ctrl+B`. After it, one key opens a page, moves to a pane by its number, steps to the next or previous pane, or starts an action such as new, delete or undo. Every action of a pane has such a key, except submitting or cancelling a form. Such a key is a **Page key**, which works from every pane of the page, or a **Pane key**, which works only while its pane is the **Active pane**. While the app is armed, the navigation shows the keys of the pages and each button shows its key, if that key works in the active pane. `prefix ?` lists every key.
- The prefix works the same while typing in a field.
- A key pressed without the prefix never changes data and never opens another page. It moves inside the active pane, starts an edit, or cancels one.
- A key pressed without the prefix never moves to another pane, with these exceptions: Enter on a row of a list moves into the pane of that row, `h` in the details of a transaction moves back to the list, and so do Esc in the pane of a **Selection** and Enter or Esc in the advanced search.
- Tab moves through the controls of the active pane and never leaves it.
- A shortcut with Alt or Cmd is kept for what is done many times while typing, such as stepping the date.

## The entering place

One place for expenses, income, transfers and debts, used entirely by keyboard.

Stories:

- I type one line per transaction in the **Quick line** and it becomes a row of fields.
- I can also fill or fix any row field by field.
- I move between cells in any direction, as in a spreadsheet, with the arrows or `h` `j` `k` `l`.
- I start a receipt with one key, type its lines, and close it with the same key.
- I can repeat the last row with a new quantity and amount.
- I can paste several lines at once.
- I see how the app reads my line while I type it, and which piece it cannot read.
- I never press Save, and closing the app loses nothing.
- When I catch up on earlier days, the date stays where I set it.

Layout:

- The page is a list of day cards on the left and one pane on the right. The pane shows the details of the chosen transaction, or the add form.
- The add form is the grid of fields, with the quick line fixed below it. New rows are added below the last one, in typing order. The grid is for adding; saved transactions are listed in the day cards. The one exception is an open receipt, which shows all its lines in the grid.
- Beside the quick line, "Reads as" shows a cell per field in three columns, and the two are as tall as each other; the quick line scrolls its own text. Where the quick line would be too narrow, "Reads as" drops below it, and on a phone it has two columns.
- The colour of a value in "Reads as" says whether it was typed, filled in or is new, and its tooltip says from where. What is worked out only from typed values (a price per unit times a quantity, a percent off, a sum, the rate of two amounts) counts as typed; what comes from the item, the top of the pane, the receipt or the rate list is filled in. Below the two, one line starts with the error or the warning of the typed line with the cursor (`/another: no category`) and goes on, after a `·`, with the result of Enter, which lines will stay, or the hint. A word that cannot be read comes before a warning; of several of one sort the first shows, and the rest are counted (`+1 more`). The line never wraps: the rest is cut at the end, not the error or the warning.
- The columns of the grid: Item, Qty, Unit, Size, Amount, Category, People, Tags, Event, Note, one "More" field, and a narrow last one with no title for the marks. A product stands under its item.
- Qty also takes the whole text of the quick line (`2 pack (40 item)`), which sets the unit and the size too. A number alone keeps the unit and size of a row that has a quantity, and a first quantity takes the usual unit as in the quick line. The Quantity row of the details works the same.
- Size shows the size of the row and takes one, with or without its brackets (`40 item`). It needs a counted unit on the row, and emptied it removes the size. It never folds.
- The price per unit has no cell. It is typed in the quick line, in Qty or in the Quantity row of the details (`2 pack (40 item) *150`), where it works out the amount, and the details show it. The details also show the last price before the row, how much this one is above or below it, and the shop and date it comes from.
- On a desktop the grid never scrolls sideways. When it is too narrow for every column, columns fold into "More", written there as in the quick line: first event and note, then tags, then people while a receipt is open. With no receipt the people stay a column. In the narrowest grid a category shows as its icon alone.
- The rare fields share the "More" field, written as in the quick line (`period:2026-11 was:25`): period, original amount, rate, price before discount, refund mark, "to finish" mark, and for a single line its date and shop.
- "More" shows the wallet of a row (`$card`) only when it is not the one a new transaction goes to, or on a receipt not the one of the receipt. Typing another moves the row, and removing it moves the row to that wallet.
- The amount shows what is stored: signed, with its currency. The last cell has the marks "not saved", "not kept", "to finish" and refund, and is empty for any other saved row.
- A transfer is one row that shows both wallets, the amounts and the fee. Its wallets are changed in "More" (`$card > $home`).
- Above the grid, one row holds the date for single lines with its two steps, the wallet a new transaction or receipt goes to, the number and money out of what was just entered, and Clear. Clear takes the saved rows and the buttons of closed receipts out of the grid, deletes nothing, and leaves the rows that are not saved yet.
- While a receipt is open, its header stands on a paper slip in the place of that row: to the left of the grid when the add pane has room for both, and above the grid when it has not. The slip holds the header fields, the total check and "Close receipt", all shown in both places, with the same keys.
- The grid shows one receipt at a time: all lines of the open one, or the single lines when none is open. The receipts closed since the app started are buttons above the grid.
- In the day cards a receipt is one row with its shop, number of lines and sum. It folds open to its lines, in their order. The open receipt starts unfolded, the others folded.

Shared and per row:

- Single lines use the date shown at the top. It stays as set until changed and does not jump back to today.
- A single line or a new receipt goes to the last single wallet chosen above the list, also while the list shows all wallets. `$wallet` on a quick line is for that one transaction. The choice above the list, all wallets too, comes back after a restart. It never changes an open receipt.
- Starting a receipt shows its slip with the date and wallet prefilled and the cursor on the shop. While it is open, quick lines become its lines. After it is closed, lines are single lines again. A closed receipt can be continued.
- The header fields (shop, date, wallet, tags, people, event, note, discount, printed total) are fields with suggestions and are not part of the arrow grid. Tags, people and event are written there with their markers (`#home-ag`, `@wife`, `^Ramadan_2026`); the others have no shorthand.
- Every line shows its own full values.
- A transfer is refused inside an open receipt.
- The foot of the slip shows the number of lines, the paid sum, the printed total and the difference. There is no total for the whole evening.

Moving and editing:

- A cell is either selected or being edited.
- Selected: the arrows or `h` `j` `k` `l` move one cell, across the rows of the grid. They do not leave the open receipt. Enter or `i` starts editing. Other letters do not start an edit. A digit or Backspace clears the cell and starts a retype.
- The grid and the **Quick line** stop at their edges. No arrow, Enter, Tab or Esc moves from one to the other.
- Editing: Enter keeps the change and selects the same field one row down. Tab keeps it and selects the next field. Esc cancels.
- A value the app cannot read stays in the cell, marked, and is not kept.
- "Repeat the last row" adds a row with everything copied except quantity, amount and note, with the cursor in the quantity.
- "Empty row" adds a row to fill field by field.
- A row is deleted at once, and one shortcut brings it back.

Suggestions:

- Suggestions show while typing, in the quick line, in a cell and in the header fields of a receipt. They open in a popover, so nothing on the page moves. Up and Down choose; Tab or Enter takes the chosen one; Esc closes them and keeps the text.
- Products and items are suggested together, in groups, a product with its item and its usual unit and size.
- The last price shows inside the quick line, after the typed text. Tab takes the proposed amount when no suggestions are open; an empty amount cell suggests it too.
- In the quick line, Enter saves every line and Shift+Enter breaks the line at the cursor, also while suggestions are open.
- "Examples" beside the hint text shows example lines. It is there while nothing is just entered, no receipt is open and nothing is typed. `prefix h` shows and hides them.
- In the quick line, Enter on a suggestion that already equals the typed text takes it and enters the line in one press.
- Enter never takes "Create ..." unless the user moved onto it. Tab takes it directly.
- A grid cell, the "More" cell, the header fields of a receipt and the change form of a **Selection** follow the name rules of the quick line: keeping an unknown item, person, tag, event or shop creates it, and a message says what was created; while a name is highlighted, Enter takes it and creates nothing; a category or a wallet is also found by a start of its name that fits only one. In the change form, removing a tag or a person creates nothing. The search creates nothing.

Saving:

- A row is saved when its line is entered, and again whenever a field is changed.
- A row with no amount, or a debt with no direction or not exactly one person, is shown as "not saved" until fixed.
- Text still in the quick line is kept on the device until it is entered or cleared.

## Quick line

The quick line is a shorthand over the fields, in the way the CSS `border` property is a shorthand for the separate border properties. Only the fields are stored; the typed text is thrown away, and a saved transaction is edited in its fields.

There is no separator between fields. A marker's name is one word, and the bare text (the item) runs until the next marker, `name:value` or bare number starts. Frequent fields have a one-character marker, rare fields are `name:value`, and the item has no marker.

| Field | Written as | Example |
|---|---|---|
| Item or product | bare text | `potato`, `persil 3kg` |
| Category | `/` | `/taxi` |
| Person | `@` | `@wife` |
| Tag | `#` | `#bribe` |
| Event | `^` | `^Ramadan_2026` |
| Wallet | `$` | `$cash` |
| Quantity | `x` | `x1.21 kg` |
| Amount | bare number | `11.64` |
| Refund mark | `!refund` | |
| "To finish" mark | a lone `?` | `taxi 20 ?` |
| Note | `;` then anything, always last | `; paid at the door` |
| Shop | `shop:` | `shop:Ak_gaya` |
| Date | `date:` | `date:12-18` |
| Period | `period:` | `period:2026-10`, `period:2026-06..2026-11` |
| Original amount | `orig:` | `orig:50usd` |
| Rate | `rate:` | `rate:19.5` |
| Price before discount | `was:` | `was:25` |
| Transfer fee | `fee:` | `fee:5` |

Names:

- A marker's name (`/`, `$`, `@`, `#`, `^`, `shop:`) is one word, and `_` in it stands for a space, as in Tailwind's arbitrary values: `^Ramadan_2026` is the event "Ramadan 2026", `/fruits_&_veggies` the category "Fruits & veggies". So `@wife potato 5` is the person Wife and the item Potato. Names never contain `_`.
- Names are found ignoring letter case. A new name keeps the case as typed, so `^Ramadan_2026` creates "Ramadan 2026".
- An unknown item, person, tag, event or shop is created when its line is entered, and "Reads as" marks it "new". While the suggestions highlight an existing name, Enter takes that name and creates nothing. A unit, a product and a wallet are never created this way.
- Not every text is a new name. In the quick line a new item needs a letter, of any script, in each of its words, except for a lone `&` between two of them (`fish & chips`); any other word without one (`5.`, `10%`, `-`) cannot be read. In an item field, where the whole text is the name, one letter is enough (`Omega 3`). A new person, tag, event or shop needs a letter or a digit, and an event or a shop that starts with `-` is never new. An existing name is found whatever is in it.
- Picking a suggestion writes the name with `_` for its spaces.
- The item has no marker and runs until the next marker or number, so `labneh cheese x1 pack 32` needs no quotes or dashes.
- A known product or item is found first by its whole name, the longest one, even with a number or a unit in it: with the product "Persil 3 kg", `persil 3 kg x1 185` is that product for 185.
- The same person, tag, event or shop typed twice is kept once, with a warning. Two different events or shops on one line cannot be read.
- The bare text searches items and products together.
- A category can only be picked, never created from the line.
- A category or a wallet is also found by a start of its name that fits only one: `/tax` is Taxi. The whole name wins over a start, and a start that fits two is refused with both names.

Order and what may be left out:

- Any order, except that the note is last. The usual order is item, quantity, amount, the rest, note.
- Only the amount is required. An item fills its last category, so `/` is typed only when there is no item, the item is new, or the category should differ.

Quantity and amount:

- Quantity: `x`, a number, an optional unit, an optional size in brackets: `x2`, `x1.21 kg`, `x2 pack (40 item)`, `x1 bottle (20 l)`. A number with no `x` is never a quantity. A unit's name is one word.
- Amount: a bare number with `.` or `,` as the decimal mark. A comma before exactly three digits groups thousands: `1,840.50`, and `1,840` is 1840. A sum works (`20+15+20`); only the total is stored.
- `*` in front of the number means price per unit, multiplied by the quantity: `potato x1.21 kg *9.62` stores 11.64. It needs a quantity on the line.
- Discount on one line: `was:25` gives the price before discount. `-10%` after the amount means the typed amount is the price before discount.
- `!refund` needs an expense category, typed or filled in: it is refused with an income category and with none.
- A period is months only, with no season words.

Debt and transfer:

- Debt: `/debt @ali -500` is money out to Ali, `/debt @ali +500` is money in from Ali. This is the only place a sign is typed. Exactly one person is required.
- Transfer: `>` between two wallets, `$cash > $home 520`. For an exchange add the amount in or the rate: `$usd > $cash 100 = 1950` or `$usd > $cash 100 rate:19.5`. A fee is `fee:5`. The spaces around `>` and `=` may be left out. Only `date:`, tags and a note may follow. On an exchange `rate:` is the main currency per one unit of the other currency, whichever of the two leaves, and it is refused when neither wallet holds the main currency. On any other line it is the rate of that one transaction.

On a receipt line:

- `#` and `@` add to the header's tags and people. `$` and `^` replace the header's wallet and event.
- A header tag or person is dropped on one line with a minus: `#-home-ag`.

A line the app cannot read:

- The piece it cannot read is marked with a wavy line, the line under the quick line starts with the word and its reason, and Enter does not save until it is fixed or removed; Enter selects that piece, and the result then only counts the lines (`Nothing saved`). An unknown name is taken as new; nothing else is guessed, and unknown text is never pushed into the note.
- Several lines pasted or typed at once: each line break is one line, every readable line becomes a row, and the unreadable ones stay in the quick line. New names in them are created, and the message counts them.
- Every line that Enter would leave is marked before Enter, wherever the cursor is: a sign at the left of the line, and a wavy line under each piece that cannot be read. A line that only lacks something, such as its amount, is marked once the cursor is on another line, and at once when an entering left it. An empty line is never marked, and neither is a line that is refused only when it is saved. The mark goes when the line is corrected, and its reason shows when the cursor is on the line.
- While several lines are typed and some are marked, the hint text says how many Enter saves and which stay (`Enter saves 3 lines · lines 2 and 4 will stay`), with a count in place of the numbers from four marked lines on.

Receipt lines (header: Home Balance, Ak gaya, home-ag):

```
potato x1.21 kg *9.62
sleepy newborn x2 pack (40 item) 300 -10%
persil 3kg x1 pack 185 was:210
water x1 bottle (20 l) 18 $cash
pepsi x1 bottle 5 @guests
kiwi x0.5 kg 14 /fruits_&_veggies
juice x1 item 12 !refund ; returned, was expired
```

Single lines:

```
/taxi 20+15+20
/pharmacy @father 86 ; blood pressure pills
/salary @ykjam 9000 period:2026-11
/gifts @sisters 900 orig:50usd ^wife_birthday
/barbershop 40 ?
/debt @ali -500
$usd > $cash 100 = 1950 fee:5 ; exchanged at the bazaar
```

## Transfers and fees

Stories:

- I enter money moved between two wallets once: from wallet, to wallet, amount.
- For an exchange I add the amount that arrived or the rate.
- I can add the bank's fee to the transfer.
- I see a transfer as one line in the day list.

Rules:

- A **Transfer** is two linked transactions: one out of the from wallet, one into the to wallet. The app creates both; a half is never created alone.
- The halves change only together. Changing the date, amount or note on one changes the other, and deleting one deletes both.
- Same currency: the two amounts are always equal. Exchange: each half holds its own amount in its wallet's currency, and the rate is shown from the two amounts.
- A transfer has a note and tags, equal on both halves. It has no item, shop, person, event, refund mark, discount, original amount or period.
- A list filtered to one wallet shows that wallet's half.
- A **Fee** is saved as a third transaction: an expense in the built-in Commission category on the from wallet, linked to the transfer and deleted with it. Its amount can be changed on its own. Reports and search see it like any expense.
- Reports never count a transfer as income or expense.

## Debts

Stories:

- I record money lent, borrowed, got back or paid back as one kind of entry: money out to a person or money in from a person.
- I see who owes me and whom I owe, per person and per currency.
- I see the totals "owed to you" and "owed by you" beside the wallets.
- On a person's page I can settle what is left or forgive the rest.

Rules:

- There is no debt record. A **Debt transaction** is a normal transaction in the built-in category Debt with exactly one person. The **Debt** with a person is worked out from these transactions.
- Only the direction is stored. The words "lent", "got back", "borrowed" and "paid back" are worked out from the balance before the line. One line may cross zero.
- One balance per person, not per loan. The note says what each loan was for. A partial repayment is another debt transaction.
- Its fields: date, wallet, amount, direction, person, note, tags, and the optional original amount and currency. Nothing else.
- Any entry of the person list can have a debt: a single person, a group or an organisation.
- The balance is kept per person per currency, in the currency of the wallet the money moved through. A repayment in another currency holds the amount received and the original amount it settles; the debt counts the original amount.
- The two totals convert other currencies with today's rate.
- A debt transaction changes the wallet balance and is neither income nor expense. With all wallets shown, the day total and the month's inflow and outflow leave it out, as they leave out a transfer. With one wallet shown, they count it.
- The debts list is a Debts page: the two totals and the people whose balance is not zero. The chosen person shows the balances and the debt transactions with a running balance. The People list shows a person's latest transactions and links to the Debts page.
- "Settle" is a form on the Debts page, prefilled with exactly what is left, today's date and the first active wallet of the debt's currency. Saving it adds one debt transaction. A repayment in another currency is typed in the quick line with the original amount.
- "Forgive the rest" is a form that asks for a category (an expense category, or an income category when the user is the one forgiven), a wallet of the debt's currency and a note. It writes two transactions in one wallet: a debt transaction that closes the balance and an expense of the same amount with that person (an income when the user is the one forgiven). The wallet does not change.
- Someone pays for the user: two lines, the amount received from the person as debt, then the expense from the same wallet.
- A debt from before the app is the first transaction with that person; the wallet's opening balance is set so that it ends up right.
- Merging two people adds their balances.

## Balance check and corrections

Stories:

- At the end of the evening I can count a wallet, type the real amount, and let the app record the difference.
- If I later remember what the difference was, I can turn the correction into a normal transaction.

Rules:

- The check is optional and per wallet.
- A **Correction** is a transaction in the built-in Correction category for the difference, dated today. When the amounts agree, nothing is written.
- A correction counts by its sign in the day total and in the month's inflow and outflow, with all wallets shown and with one.
- When a correction gets a real category, a minus correction can move only to an expense category, and a plus correction only to an income category or to an expense category as a refund. The amount never changes sign.

## Finding and fixing

Stories:

- I can find past transactions with text search over notes and a filter per field.
- I can see the total of what matches.
- I can list the lines still marked "to finish".
- I can edit a transaction in place by keyboard.
- I can select several transactions and change one field for all.
- I can delete without a confirm dialog and undo it right away.

Rules:

- The **Filters**: text, date range, wallet, category, item, person, event, tag, shop, amount range, period and the "to finish" mark. A search covers all dates, and all wallets until a filter narrows it.
- A search that starts from no filters while one wallet is shown above the list gets that wallet as its first filter. The list of the lines "to finish" starts so each time it is opened. The filter is removed like any other and does not come back during that search. When the first typed text is erased before anything else was added, the filter goes with it and the month is back. After the start the wallet shown and the filters do not follow each other.
- Different fields must all match. Several values of one field match when any of them does. The two ends of the date range and of the amount range, and the period, hold one value each.
- The text search looks in the note, the item's name and the product's name, taken together: every word of one text must be found somewhere in them. Letter case never matters, in Turkmen and Russian too.
- A parent category or a parent item also finds its children. Both ends of a range are included. An amount is compared without its sign, in the currency of the transaction's own wallet. A period finds the transactions whose period shares a month with it.
- Filters are typed in one line, with the markers of the quick line, or filled in a form, the advanced search. Both show the same filters. Categories that share a name are told apart in them, as in "Other (Food, expense)". The form refuses a range whose first date or amount is above its last, and says why.
- Above the list, from the top: the wallet shown and Add, the search line, the filters, the balance and the months. A search adds and removes nothing there but its filters. The closed select of the wallet names it, and the open list has the balance of each wallet beside its name; a phone shows only the names. The balance is that of the wallet shown, also during a search. At the desktop width one line under the search line is kept for the keys, or for why the first word that cannot be read is refused, so nothing moves.
- During a search the months do nothing. Another wallet chosen then changes no match: the list shows it once the search is cleared, and new transactions go to it. The count of the matches, their CSV file and their total are the first thing in the list and scroll with it.
- The total of the matches is their number, money in, money out and net, by the rules of the month's inflow and outflow. A transfer with its fee counts as one match.
- A line leaves the "to finish" list when its mark is cleared. Giving it a category does not clear the mark.
- In the list, delete takes the selection, or else the row that has the keyboard. In the details it takes the open transaction. When a line has left the list and its details are still open, the two are not the same one. After the delete the keyboard is on the row that came after it, else on the one before.
- A **Selection** can be made in a month or in a search. Cmd or Ctrl and a click toggles one row. Shift and a click adds every row from the last one that was clicked, toggled or current. One change gives all of it one value: category, wallet, item, date, event, shop, period, note or the "to finish" mark, or adds or removes one tag or person. Item, event, shop, period and note can also be emptied. The amount, quantity, rate, discount and refund mark are changed one by one.
- On a phone, Select beside the months starts a **Selection**. The rows then have checkboxes, and a tap on a row selects it and opens nothing; a tap on a receipt still folds it, and its checkbox takes its lines. While selecting, a bar stands in the place of everything above the list, with the number, the sum, Change, Delete and a button that clears the selection. It stays when the last row is unticked, until it is cleared. Change opens the form over the list, and the list is back once all are changed.
- When any selected transaction cannot take the change, nothing is changed. The app says how many cannot and why, and can take them out of the selection. A transfer refuses what it does not have, a fee found alone follows its transfer, and no transaction moves to a wallet of another currency this way.
- Changing or deleting a selection has one undo, which brings back everything or nothing, with the selection when the list is still the same one. The undo of a change is refused when one of the transactions has changed since.
- A delete removes the transaction. Undo is offered right after the delete; there is no bin to bring it back from later.

## Price history

Stories:

- I can open a page for an item and see every purchase with its date, shop, product, quantity and price per comparable unit.
- I see the last, lowest and highest price.
- I can narrow the page to one product or one shop.
- I see a line chart of the price over time.

Rules:

- The page opens only from an item: from a transaction that has one, from the Items page, or from a product there. From a product, or a transaction with one, it opens narrowed to that product. It never opens narrowed to a shop, and is not in the navigation.
- It always covers all time, and updates by itself. Nothing on it is stored, and nothing is edited there.
- A purchase is a transaction with money out and an item that is not a refund. An income with an item is not one. A purchase dated after today, one marked to finish, and one from an archived wallet or category all count.
- A parent item shows all its child items together, with the purchases made on the parent itself. Each row, the three prices and the tip of the chart name the item there.
- With a size, the comparable unit is what is inside (per kg, litre or piece: 2 packs of 40 for 300 is 3.75 per piece). Without a size it is the counted unit (per pack).
- Purchases are grouped by comparable unit and never compared across groups. Those with a quantity but no unit are a group of their own, "no unit".
- One group shows at a time, with a switch when there are two or more. They are in the order of their newest purchase, and the page opens on the first. When narrowing leaves nothing of the chosen group, it shows the first of those left.
- A purchase with no quantity has no price per unit, so it is not listed. A line says how many there are, within the chosen product and shop and whatever the group.
- The product and shop pickers offer only what has a purchase with a quantity, with "No product" and "No shop" when there are such purchases. A picker with nothing to offer is hidden.
- The last, lowest and highest price are of exactly the purchases listed, each with its date, shop and product. Last is the newest by date, then by time of entry. Lowest and highest compare the prices before rounding, and the newest purchase wins a tie.
- The price is the paid price per unit, with the price before discount beside it when there is one.
- Refunds are left out. A purchase in another currency is shown in the main currency with that transaction's own rate.
- The chart is one line of price per comparable unit, with a point per purchase. It marks the last, lowest and highest price.

## Reports

Stories:

- I can see at once how a month is going: what I spent and earned, what is left, and how that compares with my usual.
- I can see where the current month will end at its pace.
- I can see which categories took more or less than usual.
- I can see how one category, item, shop, person or tag has moved over the last 12 months.
- I can see which items and shops a category's money went to.
- I can see what an event cost in total and by category.
- I can see how much I have in all wallets and how it has moved.
- I can open the transactions behind any category.

Rules:

- There is one report page, for a monthly review. A report is a **Report period** and any of the search filters except the two dates. It is kept in the address, and nothing is stored for it.
- The report period opens on the current month, with a step to the previous and the next one. The other choices are a year and "all time". There is no week view and no custom date range.
- A transaction counts in the month of its date. Amounts are not spread over a period.
- Transfers and debt transactions are left out entirely, also with one wallet filtered. Fees count as expenses in Commission.
- The category kind decides the side. A refund stays on the expense side and lowers it, and an income taken back lowers the income. A "to finish" line with no category goes by its sign and counts under a row "No category".
- Every number is in the main currency, each transaction converted with its own stored rate. The transaction list still shows each amount in its own currency. The report shows whole numbers; a chart point and a transaction show the exact amount.
- A month is compared with its **Usual**: the average of the six months before it, a month with nothing counting as zero. With fewer months of data it uses those there are, and with none it shows no comparison. A month that is not over is compared with the usual up to the same day, and says so. In a shorter month that day is its last one.
- A year is compared with the year before, and a year that is not over with the same span of the year before. "All time" has no comparison.
- The top is a verdict of at most three sentences from fixed patterns: what was spent and earned and what is left, how the spending compares, and which categories took more or less. On the current month it leads with the forecast. It states facts and never judges: more than usual is red, less is green, and within 5% it says "about as usual". The last sentence names up to three categories on each side, largest difference first, and skips a difference smaller than 1% of the usual expense.
- A card shows income, expense and the difference, each beside its comparison. Corrections are a fourth line, shown only when there are any, and are in none of the other numbers.
- The forecast is shown only on the current month: what is spent so far plus what the rest of the month usually costs, taken from the same six months. It is for the whole expense, not per category.
- "What I have" is the total of all wallets at the end of each month: the 12 months up to the shown one, the months of the shown year, or every month for "all time". Archived wallets count, debts do not. Each month's end is converted with the rate valid on that day. It is hidden while a filter is set.
- The list shows the expense categories and, under its own heading, the income categories. Every category with an amount in the report period or in its comparison is listed. Parents are listed, and a parent opens to show its children. The order is by the size of the difference in money, and by amount where there is no comparison. Each row's bar is drawn against its own comparison, or against the largest row where there is none.
- Choosing a category shows its months as bars with the usual across them, its items and its shops in the report period, and its transactions, which are exactly the ones that make up its amount. A list of items or shops whose only row would be "None" is left out. A parent shows the lines of all its children.
- Choosing an item or a shop there adds it as a filter. The transactions are read-only, and opening one goes to it on the Transactions page.
- Charts: a line for the forecast, an area for "what I have", bars for a category's months. A chart shows the exact amount of a point, and choosing a month in it moves the report there. No pie charts.

## Backup, restore and CSV export

Stories:

- I can download all my data as one file.
- I can restore a backup file, after seeing what is in it, also in place of the first start question.
- The app reminds me when my last backup is old and something has changed.
- The app offers a backup when I leave the entering place after adding or changing rows.
- I can export the transactions I searched for as a CSV file.

Rules:

- A backup is one readable JSON file with every table and the data settings, named like `money-tale-2026-12-20.json`. It has no password, except the backup of a **Profile** that has one (see [Profiles](#profiles)).
- It never holds the scanning key.
- Restore replaces everything on the device. Nothing is merged.
- Before anything changes, the app shows a summary of the file (date made, number of transactions, wallets with their balances, date of the last transaction) and asks for confirmation.
- Before replacing, the app downloads a backup of the current data (the safety copy), unless the app is empty.
- A file from an older app version always restores. A file from a newer app version is refused with "update the app first". A file that is damaged or not a Money Tale backup is refused whole.
- Restore brings back the data settings and keeps the device settings, such as the theme and the reminder days. Only what points at the replaced data is cleared: the open receipt is closed, and the wallet shown above the list, the wallet of new transactions and receipts and the unsent quick-line text are forgotten. The time of the last backup becomes the time the file was made. The app then says "Backup restored".
- "Restore a backup" is also on the first start screen. After it the app opens with the file's data and main currency, without asking for a currency.
- The reminder shows when there are changes since the last backup and it is older than a set number of days: 7 by default, changeable or off. It never shows while the app is empty, which means no wallets and no transactions.
- When the user leaves the entering place after adding or changing rows, the app offers "Back up now" if the last backup is older than a day. It is never forced, and it has no key, so that the Undo key is only ever Undo.
- The web app only downloads the file. The desktop app also writes one into a folder by itself (see [Other apps and the server](#other-apps-and-the-server)). Copying a file to another disk or a cloud drive is left to the user.
- The CSV has one row per transaction, with names instead of ids. Only a receipt and a transfer keep their id, so that their rows can be put together. It cannot be restored from.
- There is no "delete everything" button.

## Receipt scanning

Built after every other recording feature.

Stories:

- From the entering place I can scan a receipt from an image file, which I drop into a dialog or choose there.
- The proposed lines appear in the grid under a new receipt, and I check and fix them like typed rows.
- I can scan a long receipt from several images, and several receipts at once.
- The app remembers how I named a printed line at a shop and proposes the same next time.
- I see which rows to check and why, and the photo beside the grid while I check.

Rules:

What a scan reads:

- A **Scan** reads the shop name, date and printed total, and per line the **Printed text**, quantity, unit, size, unit price, the printed amount, and a discount on the line when one is printed.
- A line with a discount gets the paid amount as its amount (the printed amount less the discount) and the printed amount as its price before discount.
- A receipt-wide discount and lines the reader cannot place are listed at the foot of the grid as a warning, not spread over lines.
- In a printed number, a lone separator with three digits after it is thousands in an amount ("1,234" is 1234) and a decimal in a quantity ("0,456" is 0.456).

What a scan proposes:

- The reader picks the shop from the user's shops. A shop it does not find is proposed as "Create ..." with the printed name.
- For each line the app first looks for an earlier transaction with the same printed text at the same shop and copies its item, product, category, unit and size. The newest one wins. The same means equal after ignoring upper and lower case and repeated spaces.
- When no earlier printed text at that shop is the same, the app takes a near one, so a line read with a wrong letter or cut short still finds its match. Near means one letter differs, or one text is the beginning of the other and at least 6 letters long. A row matched this way is marked.
- Only when there is none either, the reader suggests from the user's existing items, products and categories. A line with no match keeps the printed text as a proposed new item name and is marked. A printed text that cannot be an item name leaves the item empty, and the row is marked.
- A scan proposes only a new item name or a new shop, never a new product or unit. A printed unit the app does not know leaves the unit empty and marks the row.
- When the user changes the shop of a proposal, the rows not yet edited are matched again against the new shop.
- Every transaction saved from a scan keeps its printed text. That is the whole memory: fixing a wrong match is fixing that transaction.
- The scanned receipt takes the wallet used last; the user changes it in the header.

A proposal:

- Scanned rows are a **Proposal**. Nothing is saved until the user accepts it with one key, Cmd+Enter (Ctrl+Enter on Windows and Linux). That saves the receipt and every row in one go, marked ones included, and leaves the receipt open like a typed one. From then on the rows behave like typed rows.
- Proposed rows follow the rules of typed rows: a row with no category is saved as "to finish". A row with no amount cannot be saved, so Accept refuses, moves to that row and says why, and saves nothing.
- "Discard the scan" asks first and then leaves nothing.
- A scan never creates an item or shop by itself. A new name shows as "Create ..." and is created when the proposal is accepted. A name the user creates by hand in a cell of a proposed row is created at once, as in a typed row, and stays when the scan is discarded.
- A row is marked "check this" when the reader was unsure of a number, when the line had no earlier match or only a near one, when its unit is unknown, or when quantity times unit price does not equal the amount. The mark says why. Marked rows do not block saving, a key jumps to the next one, and the mark is gone once the proposal is accepted.
- The app warns when a proposal has the same shop, date and printed total as a saved receipt, and lets the user continue.
- A proposal lives only in the tab that scanned. A refresh or closing the tab loses it, and the browser asks first. Other tabs show nothing of it. A scan closes the open receipt first, and the proposal becomes the open receipt only when it is accepted.
- While a proposal is open the quick line is hidden. A missing line is added as an empty row in the grid.

The photo:

- A photo comes from the file chooser, on a laptop and on a phone, or is dropped while the dialog of "Scan a receipt" is open. Taking it with the camera inside the app, pasting it and dropping it onto the page with no dialog open are for later versions.
- The web app can open HEIC photos in every browser; it carries a decoder for the browsers that cannot.
- The photo shows beside the grid while the proposal is checked, in the place of the list of days, and can be scrolled and zoomed. It is not kept: after the proposal is accepted or discarded the photo is gone from the app.
- "Scan a receipt" opens a dialog and no file chooser. Photos are dropped anywhere in the window while it is open, or chosen with "Choose files", in as many goes as needed, and each listed file can be removed. A file that is no picture is left out, and the dialog says how many were. A file that is added again is listed once. Nothing is scanned before "Scan", and Cancel or Escape scans nothing. The listed photos are only in this tab: a refresh loses them with no question, a restore or an exit in another tab closes the dialog, and a page brought back by Back shows it as it was left. On a phone the dialog has no words about dropping.
- With a ready endpoint and an active wallet, "Add" on Transactions has a second half with a scan icon, named "Scan a receipt", which opens the same dialog. The photo of a running scan or a proposal takes the place of the list and its button.
- Several listed files are one receipt each, unless the user says "These are one long receipt" before the scan starts. At most three scans run at once. Their proposals wait in a queue and show one at a time.

The reader:

- The reader is an AI model called with the user's own key, kept only on that device. No server of ours stands in between.
- The web app calls the endpoint straight from the page, so it works only with an endpoint that answers a call from a browser. The **Desktop app** sends every request through its own core, which also reaches an endpoint that refuses a browser.
- The user sets one **Scanning endpoint**: its API style, its base URL and the key. The API style is the Anthropic style or the OpenAI style, which means Chat Completions. The base URL is typed up to and including its version part, such as `https://openrouter.ai/api/v1`. The app has no list of providers, and which model to scan with is the user's choice.
- "Test" checks that the key is valid and that the endpoint answers. Only then the model is chosen, from the models the endpoint lists, or typed when it lists none. Only then a small image is sent, to check that the model reads images.
- A change of the API style, the base URL or the key clears the model and both tests. A change of the model clears the image test. Each field is saved as it is changed, and so are the results of the tests.
- An effort level is chosen beside the model. "Provider default" comes first and sends none. Where the endpoint says which levels a model has, only those are offered; otherwise low, medium and high.
- Advanced settings hold the cap on the reply's tokens, 16,000 unless changed, and extra headers that are sent with every request.
- A receipt is one request with all its photos, each made 2048 pixels on its longest side first. Several receipts at once are one request each.
- The reply is read as it arrives. A running scan shows the photo, the seconds passed and "Stop". Stop ends the request and removes that receipt from the queue. A scan that takes longer than 3 minutes fails and can be scanned again.
- The reader returns the header and the lines as data, with amounts as printed, and the app builds the rows. The rows show when the whole reply has passed the app's check. A reply in a wrong format is sent back to the reader once with the error. A scan that still fails, that got no answer or whose reply was cut off says so and leaves nothing, and the receipt can be scanned again.
- A running scan finishes with the endpoint it started with. A change in Settings holds from the next scan.
- Only the photo and the names of the user's items, products, categories and shops are sent. Amounts, people and notes are never sent. Settings says this and advises a key with a low spend limit.
- Without a ready endpoint "Add" has no second half, and "Scan a receipt" opens no dialog: it says "No scanning endpoint is set" and offers "Open Settings". A scan that got no answer says "The endpoint did not answer. Check the connection and the base URL". The receipt can then be typed by hand in the same grid.

The on-device reader is not built. Its check on real receipts failed in December 2026 (milestone 12.2), and these rules are kept for the day it is checked again:

- The **Desktop app** on a Mac has a second reader that works on the device: Apple's text recognition and the Apple Intelligence model. It needs no connection and no key, and it sends nothing. It is built as the second part of the milestone, and only after about ten real receipts in Turkmen and Russian read well enough.
- The on-device reader is added beside the first reader and does not replace it. It takes an image file put into the file field, fills the same grid and follows every rule above. One exception: for a line with no earlier match it may suggest nothing, and the line then keeps its printed text as a proposed new item name and is marked.
- A device setting "reader" chooses between the two. It starts at the on-device reader where that one can work. Where it cannot (not a Mac, a Mac without Apple Intelligence, or Apple Intelligence switched off) the choice is shown disabled with the reason, and the first reader still works.
- Nothing is trained. What the app learns from earlier receipts is the printed text kept on each transaction, matched as above, and it serves both readers. What a reader returned before the user corrected it is not kept.
- Photos taken on the phone are moved to the laptop by the user and opened as files.

## MoneyLover import

Built last. It is made for the user's own note habits, not as a general MoneyLover importer.

Stories:

- I can bring my whole MoneyLover history into the app from its export file, with an optional first and last date.
- Before anything is saved I see a preview: counts per kind, what will be created, and what could not be read.
- I check one table that says what each old hashtag becomes: an item, a person, an event, a tag, or nothing.
- I can point several old spellings at one name.
- I tick whether each text after `;` is a shop, a product or a note.
- I can change the rules that say where each old category goes.
- I pair the transfers the app could not pair, and pick the person for loans with an empty note.
- I type each wallet's real balance, and the app sets the opening balances.
- I can remove an import and run it again with my choices kept.

Rules:

- The import adds to what is in the app. A safety backup is downloaded first.
- Every imported transaction remembers its **Import**. Each import is kept as a record: file name, date run, date range.
- Two item tags on one entry: the last is the item and the first is its parent. `x<number> <unit>` becomes quantity and unit; `3kg pack` and the like become a size. `For <period>` becomes the period. `$50; Exchange rate $1=18man` becomes the original amount and the rate, and adds a rate to the rate list.
- A list in a note becomes separate transactions in a receipt when its amounts add up to the entry's amount. Otherwise it stays one transaction with the list in the note. Nothing else is grouped into receipts.
- Text that fits no rule stays in the note as written. The untouched old note is not kept.
- "To finish" is set only when something required is missing or guessed.
- The import creates missing categories. This is the one exception to "categories are created only on the categories page".
- An old category with no rule needs the user's choice before the import can run. An old category that splits uses rules of "old category plus a tag", with a fallback.
- An outgoing and an incoming entry on the same day, with the wallet named in the note and a matching amount or rate, become one transfer. A Commission entry beside it becomes its fee. An entry left unpaired is imported as a correction.
- Loan, Debt, Debt Collection and Repayment become debt transactions. `Adjust Balance` and the mistake entries become corrections. Other Income with `#refund` becomes a refund in the expense category that entries with the same item use most.
- Wallets are created from the names in the file; a wallet with the same name is reused. A difference between the computed and the real balance becomes the wallet's opening balance.
- The user's choices are kept on the device and can be downloaded as a file.
- Removing an import deletes its transactions, including edited ones, and what it created that nothing else uses, after a count and a confirmation. Rates added to the rate list stay.
- A file whose date range overlaps an import still in the app gives a warning.

Where the old categories go (the starting rules, changeable in the preview):

| Old category | Becomes |
|---|---|
| Father, Mother, Wifey, Sisters, Family & Friends, Friends | what the entry was, with the person in the person field: allowance to Family support; gifts to Gift; phone balance to Phone; groceries to the food category with the home tag; money from the wife to From family |
| Children & Babies | Children & babies |
| Others | Household goods |
| Other Expense | Services |
| Collect Interest | Service fees or Interest; "rounding" entries become corrections |
| Marriage, Birthdays | Marriage or Birthday, with a tag or event for the occasion |
| Internet Bill | Internet or Subscriptions |
| Other Income with `#refund` | a refund in the expense category |
| Mistake expense, Mistake income, Adjust Balance | corrections |
| Loan, Debt, Debt Collection, Repayment | Debt |

## Settings

| Setting | Kind | Notes |
|---|---|---|
| Main currency | **Data setting** | locked once a transaction exists |
| Own rates | data | a list per currency with start dates |
| Theme | **Device setting** | already built |
| Scanning endpoint | device | API style, base URL, key, model, effort level, the cap on reply tokens and extra headers, with the results of its two tests; never in a backup |
| Reader | device | not built (milestone 12.2). Desktop app on a Mac only; the on-device reader where it can work, else the reader with the key |
| Backup reminder days | device | 7 by default, or off |
| Automatic backup folder | device | desktop app only, `Documents/MoneyTale` until another is chosen; the profile's own folder is inside it |

Data settings travel in a backup and are restored. Device settings stay on the device.

## Phone

- The app opens on a phone and holds its own separate data there.
- Restoring a laptop backup on the phone is the way to look at the data on the phone. It is a one-way copy that goes stale.
- There is no phone quick add, no phone "to finish" inbox and no scanning on the phone in version 1. They come with sync.

## Profiles

Stories:

- I can keep separate sets of data on one device, such as my real money and a copy for trying things out.
- I can put a password on a profile, so that someone who gets to my laptop cannot read it.
- I can leave a profile with one button.

Rules:

- A **Profile** is one separate set of data: its own wallets, transactions, lists and settings, also its **Device settings**. Profiles share nothing.
- When the app opens, it shows the **Profile choice**, with the last opened profile ready to open. When there is no profile, it asks to create one. The profile choice has the theme last used on the device.
- A new profile takes a name, which is required, and a password, which is optional. Nothing else is asked. The name of the first profile is filled in as "Main" and can be changed. Escape goes back to the profile choice when there is a profile.
- Two profiles cannot have the same name. Capital letters and spaces around the name make no difference.
- After a profile is created the app opens as on a first start: it asks for the main currency or a backup to restore.
- Data entered before profiles existed becomes a profile named "Main" with no password.
- A new profile asks for a password, the first one of a device too, unless "No password" is ticked, which hides the password fields and the warning. The password is typed twice and can be of any length, but not empty. The app warns that a forgotten password loses the data: there is no way back in except a backup.
- The data of a profile with a password is encrypted on the device at all times. The password only unlocks it while the profile is open. It is a guard against someone at the laptop, also one who looks into the browser's storage.
- Choosing a profile with a password asks for the password in its row. A wrong one opens nothing and shows a message. There is no limit on tries.
- A password cannot be added, changed or removed later. To protect existing data, create a new profile with a password, restore a backup into it, and delete the old profile.
- Refreshing the page comes back into the open profile without asking for the password. A new tab starts at the profile choice, and after a profile is chosen it opens at the address the tab was given. A tab that the browser reopens or duplicates may come back unlocked; **Exit** is the sure way to lock.
- **Exit** closes the profile and goes back to the profile choice, in every tab that has this profile open. It is the last row of the sidebar, the last group of Settings on the phone, a command, and a button on the first start question and on the screen that says the data could not be opened. `prefix shift+q` does it in all of these places, without asking.
- Two tabs can have different profiles open.
- On the profile choice, Tab goes round the profiles and "New profile", and the arrows move between the profiles. `prefix n` starts a new profile, `prefix e` renames and `prefix x` deletes the profile that had the focus last. The keys show there while the app is armed, as `prefix ?` works only in an open profile. The "⋯" of a profile does the same by mouse and touch, and is no Tab stop. A click on an empty spot gives the focus back to that profile, unless a field is open.
- A profile is renamed and deleted on the profile choice, never from inside an open profile. Neither asks for the password, so a profile with a forgotten password can still be deleted. Deleting asks to type the profile's name, and closes the profile in every tab that has it open. It keeps the profile's automatic backups on disk, and in the **Desktop app** the dialog says so.
- The names of the profiles are shown to anyone who opens the app. Only what is inside is protected.
- The backup of a profile with a password is a **Protected backup** with the same password, also the **Safety copy** and the automatic backup of the **Desktop app**. The backup of a profile without a password stays a readable file. The CSV export is always readable.
- Any profile can restore any backup. Restoring a protected backup asks for its password every time. After the restore the data is protected, or not, as the profile it is now in.

## Later versions

None of these changes what version 1 stores; each only adds to it.

| Feature | What it does |
|---|---|
| Sync | For one person's devices. The first device uploads its data; every later device downloads a safety backup and replaces its own data. Nothing is merged. The same name made on two devices shows as duplicates, fixed with merge. |
| Phone quick add and scanning | A quick entry "before I forget" and a queue of receipt photos, picked up in the evening session. |
| Receipt photos | Keeping a receipt's photo to look at later, exporting the photos as one archive and putting it back after a restore. Scanning from the camera, the clipboard or a file dropped onto the page while the dialog of "Scan a receipt" is closed. |
| Event budgets and pages | An event gets a budget amount and a page with its totals. |
| Budgets | A **Budget** is a planned amount per month for one category or for all spending. A parent's budget counts its children. |
| Recurring entries | A **Recurring entry** proposes the same transaction on a schedule for the user to confirm. It never saves silently. |
| Profiles | Unlocking with a passkey, locking after some idle minutes, adding or changing a password on an existing profile. |
| Backup | Automatic backup to a chosen folder in the web app (the desktop app has it), a password on the file of a profile that has none, photos in the backup. |
| Reports | Spreading an amount over its period, a custom date range, grouping by any field, a total quantity per item, saved reports, exporting a report, AI analysis. |
| Wallets and rates | Wallet kinds, fetched rates. |
| Products | Barcode, shop article number, a brand list. |
| Debts | Due dates, reminders, interest, repayment schedules, separate loans per person. |
| Categories | More than two levels, a hand-made order, custom icons. |
| Transactions | Time of day, a photo on a transaction with no receipt. |
| Other apps | The iOS and Android apps, and a server for sync. See [Other apps and the server](#other-apps-and-the-server). |

### Other apps and the server

Decided on 2026-12-27. The first version of the desktop app is built. Nothing else here is. The work is tracked in issue #63.

**Desktop app**

- The desktop app is the web app inside a Tauri window. It shares the pages and the logic of the web app and adds what only a desktop app can do.
- It works fully offline. Nothing of the app is loaded from a host. The one thing it asks a host for by itself is whether a newer version exists.
- The web app stays the main app. The desktop app is a second shell around it, and the tests of the web app stay the ones that count.
- For macOS on Apple Silicon only. It has no Apple signature and is not notarized, so macOS blocks the first open of a downloaded app until the user allows it in System Settings. It is signed ad hoc, or macOS would call it damaged and offer no way to allow it.
- Each GitHub release carries it as `Money-Tale-<version>.dmg`, built by the release workflow. A build that fails holds back neither the web app nor the release.
- It updates itself from the latest GitHub release (see "Desktop app: updates").
- The data stays in the same kind of storage as in the browser. A real file on disk comes from the automatic backup to a chosen folder, not from the database itself.
- This holds only if a trial passes: inside the Tauri window on macOS the database opens, is still there after a restart, and is as fast as in the browser with 20,000 transactions. If the trial fails, the database becomes a file on disk that the Rust side opens.
- The desktop app and the web app each hold their own data. Until sync is built, data moves between them with a backup file.

**Desktop app: the trial**

- The trial is the first work on the desktop app, in a pull request of its own. Nothing else is built until it has a result.
- It gets its 20,000 transactions by restoring a backup file that the web app made from the data of the speed test.
- It passes only when all of these hold in the built app, not in the dev window:
  1. The database opens on the first start with the network off.
  2. The data is there after quitting the app and after restarting the Mac.
  3. The data is there after the app is built again and replaced.
  4. Finding and scrolling with 20,000 transactions feel the same as in Chrome.
  5. Restoring the backup of 20,000 transactions takes a time the user accepts.
- "As fast as in the browser" means Chrome, where the user runs the web app, and it is judged by feel. Rough timings of both are written down with the result.
- If the trial fails, the work stops and the user decides what comes next. The database as a file on disk changes `src/db` for both apps and gets its own design.
- If the trial passes, its `src-tauri/` folder becomes the start of the desktop app, and the choice of storage is written as an ADR with the timings in it.
- The trial was run on 2026-12-27. The database opened and kept its data, but some finds took about a second and fast scrolling was rougher than in Chrome. The user chose to keep the storage of the webview for now, since the automatic backup covers a loss (ADR 0007). The user did not ask for their own checks of the built app. A restart of the Mac and a start with Wi-Fi off were not checked.

**Desktop app: the first version**

- It is built, beside milestones 11 to 15, on backup and restore.
- The first version makes the three files of the web app work: the backup, the safety copy and the CSV export.
- The automatic backup to a chosen folder is in the first version too. The trial showed that the webview does not promise to keep the data, so a real file on disk has to exist from the first day.
- The desktop app does not ask for lasting storage and has no line about it in the settings: inside the Tauri window the answer is always no.
- "Back up now" and the CSV export open the system's save window. It proposes the same file name as the web app and opens in the folder macOS remembers. The save window has no folder setting of its own.
- Cancel in the save window means nothing happened: no file, the date of the last backup unchanged, the reminder still due, and no message.
- The safety copy is written straight to Downloads without a save window, because a cancelled window in the middle of a restore would leave no way back. It never replaces a file: when the name is taken, a number is added. If it cannot be written, the restore stops and nothing is changed.
- After a restore that made a safety copy, the desktop app says where it is: "Backup restored. The data from before is in Downloads."
- A backup to restore is chosen the same way as in the web app.
- The desktop app has one window, and no way to open a second. It closes from every screen, also from the **Profile choice**.
- The navigation keys keep their prefix (ADR 0005), so both apps have one set of keys.
- A new version comes from building the app again and replacing it. The desktop app has no update prompt. A desktop app built from older code refuses a backup from a newer web app until it is built again.
- The bundle identifier is `com.suleymanyaryev.moneytale` and is never changed: the data belongs to it, as the data of the web app belongs to its address.
- The dev window holds its own data, apart from the built app, and writes its automatic backups into `Documents/MoneyTale-dev`.

**Desktop app: the automatic backup**

- The automatic backup exists only in the desktop app. The web app keeps its reminder.
- It writes a backup of the open **Profile** 10 minutes after the last change, on **Exit**, and when the window is closed. It writes only when something changed since the last automatic backup, and never while the app is empty, so an app that lost its data cannot write an empty file over good ones. A profile that is not open gets none.
- Each profile has a folder of its own, named after it, so the files are `Documents/MoneyTale/Main/money-tale-<date>.json`. A `/` in the name becomes `-`. When a folder of that name is there at the first automatic backup of a profile, it takes `Main 2`, then `Main 3`, and keeps it, so it never replaces or deletes the files of another. After a rename the next backup takes a new folder by the same rule, and the old one stays.
- The automatic backup of a profile with a password is a **Protected backup** with that password, also while it is being written.
- **Exit** hides the data at once and waits about 5 seconds at most. A backup that is not finished by then, or that fails, stays due until the profile is next opened.
- Cmd+Q closes the window, so it writes too. Quitting from the Dock, logging out and shutting down do not. What they leave is written after the profile is next opened: ten minutes later, on **Exit**, or when the window is closed. A refresh starts the ten minutes again.
- It keeps one file per day and replaces the file of the day on each run. It writes into `money-tale-unfinished.json` first and renames it, so a write that is cut off leaves the file of the day as it was. Of its own files it keeps the newest 30 of each profile, by the date in the name, and deletes the older ones.
- Its files have the same name as a manual backup, `money-tale-<date>.json`. A manual backup saved into the profile's folder is replaced by the automatic one of that day and counts among the 30.
- The folder is `Documents/MoneyTale` until the user chooses another in the settings, through the system's folder window. The folder is a device setting, so each profile has its own choice, and a new profile starts with `Documents/MoneyTale`. Choosing another moves and deletes nothing in the old one. A chosen folder that is missing later is not made again.
- The app keeps the right to write into a chosen folder after a restart, and also into folders chosen before it and to files chosen in the save window. Tauri's own plugin `persisted-scope` keeps it, on the Rust side.
- When the folder is gone or cannot be written, the app says that the automatic backup failed, once each time the profile is opened. The settings show the time of the last automatic backup.
- An automatic backup counts as the last backup, so the reminder stays quiet while automatic backups succeed and comes back when they have failed for longer than the reminder days.
- Getting the data back is the ordinary "Restore a backup": the user chooses the newest file in the profile's folder. There is no button of its own for it.

**Desktop app: updates**

- The app checks the latest GitHub release for a newer version when it starts, and on "Check for updates" in Settings. The dev window does neither.
- A newer version shows a message at the foot of the page, also on the **Profile choice**: "Money Tale 0.5.0 is ready." with "Later" and "Install and restart". "Later" hides it until the app is started again, or until a version newer still is found.
- "Install and restart" downloads the update and shows how far it is, writes the automatic backup of the open profile when one is due, installs, and opens the app again. A download that fails says so in the same message, with "Try again".
- A check that fails, as without a connection or for a release whose desktop build failed, says nothing outside Settings.
- The Version row of Settings says whether the app is up to date, and has "Check for updates", or "Install and restart" once a newer version is found.
- The app only moves to a newer version, and only to one signed with the project's update key, whose public half is in `src-tauri/tauri.conf.json`. This key is Tauri's own and has nothing to do with Apple. Without its private half no installed app can be updated again, only replaced by hand.
- The first version with the updater is installed by hand from its `.dmg`.
- The web app keeps its own update prompt.

**Desktop app: the backup before an update**

- When a new version has to change the stored data of a profile, it first saves a backup of that profile as it was, and only then changes the data. This happens for each profile, when it is first opened in the new version, however the app was updated.
- The file is `money-tale-before-update-<version>.json`, named after the new version, in the folder of the profile's automatic backups. For a profile with a password it is a **Protected backup**. The automatic backup never replaces or deletes it.
- It holds the data as the older version wrote it, so the older version restores it, in a new profile. Restored in the same new version, the same change runs again.
- The newest 3 of these files are kept for each profile, by the version in the name. They do not count among the 30 daily ones.
- An empty profile, and an update that changes no stored data, get no file. It is not the last backup, so the reminder and the automatic backup go on as before.
- When the file cannot be written, the data is not changed and the profile stays closed. The app says where it could not write, with "Try again", "Choose another folder" and "Exit profile". The older version still opens the profile.
- A change that fails after the file was saved leaves the data as it was. The next try keeps that first file.
- The web app has none: it cannot write a file by itself.

**Desktop app: the code**

- The desktop app is a separate build with a flag. That build leaves out the service worker, the install manifest and the update prompt. The build of the web app stays as it is.
- Every `@tauri-apps/*` import stays in `src/shared/desktop`, checked by dependency-cruiser, so no feature calls Tauri itself. A feature that differs in the desktop app reads the build's one constant, `isDesktopApp`.
- The desktop app is checked by hand against the acceptance criteria of issue #63. Unit tests mock Tauri, and no test drives its window. `pnpm check` gets no Rust step.
- Rust is installed with mise at a version set in `mise.toml`. The scripts are `pnpm desktop` and `pnpm desktop:build`.
- The work comes as two pull requests: the trial, then the desktop build with the saving of files and the import rule.

**Phone apps**

- The phone apps are native: Swift for iOS first, then Android. They share no code with the web app. They share the backup format, the tables and the sync rules.
- The first phone app does quick add and scanning (see the table above), not the whole app.

**Server**

- The signaling server and the sync engine are written in Rust. The user's reasons: it is fast and light on resources, and they want to learn Rust.
- How sync works is decided when sync is built. The design asked for so far is in issue #38.
- The sync rules are written as a document before the Swift app is started, because Swift and Kotlin have to follow the same rules as the web app.

**One repository**

- Everything lives in this repository. The web app stays at the root, and the others sit beside it as plain folders: `src-tauri/`, `server/`, `ios/` and `android/`.
- The repository is not made a pnpm workspace. No TypeScript is shared with the Rust server or the native apps, so there is nothing for a workspace to share.

**Not settled yet**

- **Sync before the phone app:** a quick add on the phone is useful only when its entries reach the other devices. So sync and its document would have to come before the Swift app. Not confirmed.
- **What only the desktop app does:** the save window and the automatic backup to a folder are in the first version. Updates from inside the app are built. Scanning on the device was planned as the on-device reader of [Receipt scanning](#receipt-scanning) (milestone 12.2) and is not built, because its early check failed. Anything else that heavy needs a larger Rust side and is not decided.
- **Rust shared between the desktop app, the server and Swift:** possible only for some sync designs, so it waits for the sync decision.
