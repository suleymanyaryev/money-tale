# Categories: structure and starting list

Type: grilling
Status: resolved
Blocked by: 03

## Question

What is the category tree in version 1?

- Two levels, each with an icon; separate trees for income and expense?
- Is the starting list the MoneyLover list as used in 2026, cleaned up (for example `Others`, `Other Expense`, `Collect Interest` used for LMS fees and cashback)?
- No category is named after a person (decided in "Kinds of labels"): where do today's entries under Father, Mother, Wifey, Sisters and Family & Friends go?
- Does picking an item fill in the category?
- Renaming, merging, archiving and deleting a category that has transactions.

From "Wallets, transfers, exchange and corrections": three built-in categories exist: Transfer (cannot be renamed, deleted or picked by hand; never income or expense), Commission (the fee of a transfer) and Correction (made by "count the wallet"; its own line in reports). Whether Commission and Correction can be renamed or picked by hand is open here.

From "People and debts": Debt is a fourth built-in category, neither income nor expense, with a stored direction. The user wants every other category to be either an expense category or an income category, which decides the direction of the amount; a refund is a line in an expense category with the refund mark. Whether the kind can change, and the two lists, are open here.

## Answer

Resolved with the user on 2026-12-20. The terms Category, Category kind and Built-in category are in `GLOSSARY.md`.

### Kind and direction

- Every category the user makes is an expense category or an income category. The kind is chosen at creation and can change only while the category has no transactions.
- The category gives the direction of a line: expense is money out, income is money in. The refund mark exists only on expense categories and turns the line into money back.
- A "to finish" line with no category counts as money out until it gets a category.

### Tree

- Two levels, no more. A child has the kind of its parent.
- A transaction may sit on a parent directly. Reports add the children into the parent.
- Every category has its own icon. The colour belongs to the top-level category; its children share it.
- No hand-made order. The picker ranks by what is typed and by how often a category is used; the categories page and reports sort by name or amount.

### Built-in categories

- Transfer, Debt, Correction and Commission sit outside the tree. They cannot be renamed, moved, merged, archived or deleted.
- Transfer, Debt and Correction are made only by their own actions and are neither income nor expense.
- Commission is an expense category. Besides the fee of a transfer, the user can pick it by hand for a fee paid outside a transfer.
- When a correction later gets a real category, a minus correction can move only to an expense category, and a plus correction only to an income category or to an expense category as a refund. The amount never changes sign.

### Managing categories

- Add: only on the categories page, never from the picker while typing a line. The user gives a name, an icon, and either a parent (which gives the kind) or a kind plus a colour for a top-level category. A name is used once among the categories under the same parent, and once among top-level categories of the same kind.
- Rename: always.
- Move: a child can go to another parent of the same kind or become top-level; a category with children cannot become a child.
- Merge: same kind only; every transaction moves to the kept category.
- Archive: hidden from the picker, kept on old transactions and in reports. Archiving a parent archives its children.
- Delete: only with no transactions and no children.

### Starting list

All editable. Built from the examples in `docs/old-app/how-i-record-transactions.md`; the user adds what is missing.

| Group | Categories |
|---|---|
| Food | Fruits & veggies; Dairy & eggs; Meat, poultry & fish; Bread; Water; Other food; Snacks & drinks; Takeaway; Restaurants & cafe |
| Home | Cleaning & hygiene; Household goods; Furniture; Appliances; Repairs; Services |
| Bills | Electricity; Water bill; TV; Internet; Phone; Subscriptions |
| Transport | Taxi; Tickets |
| Personal | Clothing; Barbershop; Personal care |
| Health | Pharmacy; Doctor & tests |
| Family | Baby; Family support |
| Giving | Gifts; Charity |
| No group (expense) | Documents; Other expense |
| Income | Salary; Project; Service fees; Selling; Gifts received; From family; Cashback & interest; Other income |

### Where old categories go

- Father, Mother, Wifey, Sisters, Family & Friends, Friends: gone. Each entry moves to what it was, with the person in the person field: allowance to Family support; flowers, coat and gifts to Gifts; phone balance to Phone; groceries for the other home to the real food category with its home tag; money from the wife to From family.
- Children & Babies becomes Baby.
- Others (household goods) becomes Household goods. Other Expense (delivery, tailor, dry cleaning) becomes Services.
- Collect Interest splits into Service fees (LMS income) and Cashback & interest; its "rounding" entries become corrections.
- Other Income used for refunds is gone: a refund is the refund mark on the expense category.
- Mistake expense and Mistake income are gone: they are corrections.
- Marriage and Birthdays become Gifts, with a tag or event for the occasion.
- Internet Bill splits into Internet and Subscriptions.
