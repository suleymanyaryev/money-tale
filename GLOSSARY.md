# Money Tale

Recording one person's money: what was bought, for whom, from which wallet.

## Language

**Transaction**:
One amount of money in or out of one wallet on one date, with exactly one **Category** and at most one **Item**. It never contains item lines.
_Avoid_: Entry, record, operation

**Wallet**:
A place money is kept, such as Cash TMT or a bank card, holding one currency. Its balance is its opening balance plus its transactions.
_Avoid_: Account, pot

**Transfer**:
Money moved between two of the user's wallets, made of two linked transactions: one out and one in. It is never income or expense.
_Avoid_: Outgoing transfer, incoming transfer

**Exchange**:
A **Transfer** between wallets of two currencies, so with two different amounts. It is still a transfer, not a kind of its own.

**Fee**:
What a bank takes for a transfer, recorded as an expense that belongs to that transfer.
_Avoid_: Commission (that is the fee's category)

**Correction**:
A transaction that makes a wallet's balance match the money really counted in it.
_Avoid_: Adjust balance, mistake expense, mistake income

**Main currency**:
The currency all totals are shown in. The user chooses it at first start; TMT is only the suggested choice.
_Avoid_: Base currency, home currency

**Rate**:
The user's own price of one unit of a currency in the **Main currency**, valid from a date. Every transaction keeps the rate it was saved with.
_Avoid_: Exchange rate, official rate

**Original amount**:
The amount and currency a price was named in, when they differ from what left or entered the wallet, such as $50 for a gift paid as 900 TMT.
_Avoid_: Foreign amount

**Category**:
The kind of spending or income a transaction is, such as Pharmacy or Salary. A transaction has exactly one, and the list is short. A category may have one parent category, one level only.
_Avoid_: Group, type

**Category kind**:
Whether a **Category** is an expense category (money out) or an income category (money in). It gives the direction of every transaction in the category.
_Avoid_: Category type, sign

**Built-in category**:
One of Transfer, Debt, Correction and Commission: a **Category** the app owns, outside the list the user manages.
_Avoid_: System category, special category

**Item**:
The thing a transaction bought, such as Potato or Labneh cheese. A transaction has at most one, and an item may have one parent item.
_Avoid_: Item tag, product (a **Product** is an exact thing under an item)

**Product**:
An exact thing that can be bought, such as Persil 3kg, belonging to one **Item**. A transaction has at most one, and bazaar goods have none.
_Avoid_: Brand, article, SKU

**Unit**:
What a quantity is counted or measured in: a built-in measure such as kg or l, or a counted unit such as pack or bottle.
_Avoid_: Measure unit, packaging

**Size**:
How much is inside one counted **Unit**, such as 3 kg in a pack or 40 pieces in a pack.
_Avoid_: Pack size, volume, weight

**Purchase**:
A **Transaction** with money out and an **Item** that is not a **Refund**.
_Avoid_: Buy, order

**Comparable unit**:
What a price is shown per: what is inside when the **Purchase** has a **Size** (kg, l or piece), otherwise its counted **Unit**. Prices in different comparable units are never compared.
_Avoid_: Base unit, price unit

**Price history**:
The prices paid per **Comparable unit** for an **Item** over time, by **Product** and **Shop**, worked out from its **Purchases** and never stored.
_Avoid_: Price tracking, price list

**Person**:
Someone a transaction is for or from, or who owes or is owed money: a single person, a group such as Guests, or an organisation such as an employer.
_Avoid_: Contact, payee, person tag

**Debt**:
The amount between the user and a **Person**, in either direction and per currency, worked out from their **Debt transactions**.
_Avoid_: Loan, liability

**Debt transaction**:
A transaction in the built-in **Category** Debt with exactly one **Person**: money out to them or money in from them.
_Avoid_: Loan, debt collection, repayment (as separate kinds)

**Event**:
A named occasion that transactions belong to, such as Ramadan 2026 or a renovation. A transaction has at most one.
_Avoid_: Event tag, project

**Receipt**:
An optional group of transactions entered together from one purchase, sharing a date and **Shop**. It exists whether or not a paper receipt was scanned, and a single transaction needs none.
_Avoid_: Purchase, bill, order

**Header**:
What the lines of a **Receipt** share, such as its date, **Shop** and **Wallet**, with the printed total and the note of the receipt itself. A **Line** can still have its own wallet, people, tags and **Event**, but not its own date or shop.
_Avoid_: Receipt details, top

**Line**:
A **Transaction** that belongs to a **Receipt**, with a place in its order. It is complete without the receipt.
_Avoid_: Item line, position, receipt item

**Slip**:
The part of the entering place that looks like a paper receipt. It shows the **Header** of the open **Receipt** and checks the sum of its **Lines** against the printed total.
_Avoid_: Receipt form, header panel

**Scan**:
Reading a photo of a paper receipt into proposed transactions, which the user checks and saves in the same grid as typed ones.
_Avoid_: Import (that is bringing in data from another app), OCR, parse

**Proposal**:
The receipt and rows a **Scan** made, shown in the grid and not yet saved. Accepting it saves all of it at once; discarding it leaves nothing.
_Avoid_: Draft, preview, scan result

**Scanning endpoint**:
The AI service a **Scan** sends its photos to, which the user sets up with their own key. It is a **Device setting**, and there is one at a time.
_Avoid_: Provider, AI settings, model (that is one part of it)

**Import**:
Bringing the history from another app's file into Money Tale as ordinary transactions. Each imported transaction remembers the import that made it, so one import can be removed whole.
_Avoid_: Migration, sync, restore

**Data setting**:
A setting that belongs to the money data and travels with it in a backup, such as the **Main currency**.
_Avoid_: Preference, option.

**Device setting**:
A setting that belongs to one **Profile** on one device and never leaves that device, such as the theme or the scanning key.
_Avoid_: Preference, local setting.

**Profile**:
One separate set of data on a device, with a name and an optional password. Profiles share nothing; a **Wallet** belongs to one profile.
_Avoid_: Account, user, workspace

**Profile choice**:
The screen that lists the **Profiles** of the device, shown before any is open.
_Avoid_: Login, lock screen, profile picker

**Exit**:
Closing the open **Profile** and going back to the **Profile choice**. A profile with a password then needs it again.
_Avoid_: Lock, log out, sign out

**Web app**:
Money Tale opened in a browser or installed from it.
_Avoid_: PWA, site

**Desktop app**:
Money Tale in its own window on a computer, holding its own data apart from the **Web app**.
_Avoid_: Tauri app, native app

**Backup**:
One file with all the money data as it was at one moment, the **Data settings** with it and no **Device setting**. Restoring it replaces everything; nothing is merged.
_Avoid_: Export (the CSV of the matches is one), dump, snapshot

**Protected backup**:
A **Backup** that needs a password to read, made by a **Profile** that has one.
_Avoid_: Encrypted backup, locked backup

**Automatic backup**:
The **Backup** that the **Desktop app** writes by itself, of the open **Profile** and into a folder of that profile. It is a **Protected backup** when the profile has a password.
_Avoid_: Auto-save, sync

**Safety copy**:
The **Backup** of the current data that the app saves just before it replaces that data, so that the replacing can be taken back. The **Web app** downloads it, and the **Desktop app** writes it into Downloads.
_Avoid_: Rollback file

**Budget**:
A planned amount of spending per month, for one category or for all spending. Not in version 1.
_Avoid_: Limit, plan.

**Recurring entry**:
A template that proposes the same **Transaction** again on a schedule, for the user to confirm. Not in version 1.
_Avoid_: Repeat, subscription, scheduled transaction.

**Printed text**:
The words a shop's receipt prints for one line, kept on the transaction a **Scan** made. The same printed text at the same **Shop** later proposes the same **Item** and **Product**.
_Avoid_: Raw name, receipt name, alias

**Refund**:
A transaction marked as money back, in the same **Category** as the original spending, lowering that category's total.
_Avoid_: Return, reversal

**Period**:
The months a transaction is for, when they differ from its date, such as a salary paid in December for October.
_Avoid_: For-period, billing period

**Shop**:
The place a transaction was bought at. Every transaction from one receipt has the same shop.
_Avoid_: Place, store, merchant

**Tag**:
A free label for what no other field says, such as home-ag or refund. A transaction has any number, and a tag should not repeat its **Category**, **Item**, **Person**, **Event** or **Shop**.
_Avoid_: Hashtag, label

**Note**:
Free text on a transaction. It never holds a **Tag**, **Item**, **Person**, **Event** or quantity.
_Avoid_: Description, comment

**Quick line**:
The place where transactions are typed as text, one **Typed line** each. Only the fields are kept, never the typed text.
_Avoid_: Shorthand, one-liner, command

**Typed line**:
One line of text in the **Quick line**, which fills the fields of one **Transaction** or **Transfer** at once. Entering saves it, or it stays in the quick line when the app cannot read it or it lacks something.
_Avoid_: Line (that is a transaction of a **Receipt**), row, entry

**Just entered**:
The **Transactions** entered since the app started or since they were last cleared, in the order typed. They are shown together so that they can be fixed in place and their sum checked against paper. Each is saved the moment it is entered, so clearing them deletes nothing.
_Avoid_: Batch, session, draft

**Shown wallet**:
What the list of transactions of a month is limited to: one **Wallet**, or all wallets. A search that starts while it is one wallet has that wallet as its first **Filter**, and is not limited by it otherwise.
_Avoid_: List wallet, current wallet, active wallet

**Remembered wallet**:
The last single **Wallet** chosen as the **Shown wallet**. A new **Transaction** goes there unless its **Typed line** names another. Choosing all wallets leaves it as it was.
_Avoid_: Default wallet, entering wallet

**Filter**:
One field and one value that a **Transaction** is searched by, such as the **Tag** home-ag or an amount of at least 50. Filters of different fields must all match, and of several in one field any may.
_Avoid_: Condition, criterion, query

**Report**:
The review of income and expense over one **Report period**, in the **Main currency**, narrowed by any **Filters**. It is worked out from the **Transactions** and never stored.
_Avoid_: Statistics, analytics, dashboard

**Report period**:
The dates a **Report** covers: one month, one year, or all time. It is not the **Period** of a transaction.
_Avoid_: Period, range, date range

**Usual**:
What a month is compared with in a **Report**: the average of the six months before it, a month with nothing counting as zero. A year has no usual and is compared with the year before.
_Avoid_: Average, baseline, normal, previous period

**Selection**:
The **Transactions** the user has picked in the list to change or delete together. A **Transfer** is in it whole, and the one transaction whose details are open is not a selection.
_Avoid_: Marked transactions, bulk, batch

### Keyboard

**Page**:
What one link of the main navigation opens, such as Transactions or Wallets.
_Avoid_: Section, screen

**Pane**:
A numbered part of a **Page** that takes the keyboard as one unit, such as the list of transactions or the **Quick line**.
_Avoid_: Section, panel, area

**Active pane**:
The **Pane** that has the keyboard.
_Avoid_: Current pane, focused pane

**Prefix**:
The key press that makes the next key move the keyboard to a **Page** or a **Pane**, or start an action, in place of typing it. The app is armed between the prefix and that key.
_Avoid_: Leader, mode

**Pane key**:
A key after the **Prefix** that works only while its **Pane** is the **Active pane**.
_Avoid_: Local key

**Page key**:
A key after the **Prefix** that works from every **Pane** of a **Page**.
_Avoid_: Global key
