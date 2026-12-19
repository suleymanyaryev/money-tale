# Money Tale

Recording one person's money: what was bought, for whom, from which wallet.

## Language

**Category**:
The kind of spending or income a transaction is, such as Pharmacy or Salary. A transaction has exactly one, and the list is short.
_Avoid_: Group, type

**Item**:
The thing a transaction bought, such as Potato or Labneh cheese. A transaction has at most one, and an item may have one parent item.
_Avoid_: Item tag, product (a product is an exact branded thing)

**Person**:
Someone a transaction is for or from, or who owes or is owed money: a single person, a group such as Guests, or an organisation such as an employer.
_Avoid_: Contact, payee, person tag

**Event**:
A named occasion that transactions belong to, such as Ramadan 2026 or a renovation. A transaction has at most one.
_Avoid_: Event tag, project

**Receipt**:
A group of transactions entered together from one purchase, sharing a date, wallet and **Shop**. It exists whether or not a paper receipt was scanned.
_Avoid_: Purchase, bill, order

**Shop**:
The place a receipt came from. Every transaction from one receipt has the same shop.
_Avoid_: Place, store, merchant

**Tag**:
A free label for what no other field says, such as home-ag or refund. A transaction has any number, and a tag never repeats its **Category**, **Item**, **Person**, **Event** or **Shop**.
_Avoid_: Hashtag, label

**Note**:
Free text on a transaction. It never holds a **Tag**, **Item**, **Person**, **Event** or quantity.
_Avoid_: Description, comment
