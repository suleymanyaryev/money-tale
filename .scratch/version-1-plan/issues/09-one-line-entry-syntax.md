# One-line entry syntax

Type: grilling
Status: open
Blocked by: 03, 04, 06

## Question

What is the one-line shorthand for a transaction, and how does it map to the separate fields?

Separate fields are the base way of entering (decided in "Kinds of labels"). The one-line form is a shorthand over them with its own syntax, in the way the CSS `border` property is a shorthand for the separate border properties. The old habit, `#home-ag #washing-powder x1 3kg pack; Persil`, is only a starting point.

- The grammar: how item, quantity and unit, amount, person, event, tag and note are each written and told apart; which can be left out; the order.
- What the app suggests while typing, and how a value that does not exist yet is created.
- Is the typed line kept, or only the fields?
- Where the shorthand is offered: in the keyboard multi-add grid, on the phone, or both.

Already decided in "Transaction shape": the amount accepts a sum and stores the total. The syntax also has to cover the refund mark, the period (first and last month), a discount, and the "to finish" mark.

From "Wallets, transfers, exchange and corrections": the syntax also has to cover a transfer (from wallet, to wallet, amount, amount in or rate, fee), and on a transaction the original amount with its currency and a changed rate.

From "Products, quantity, units and price history": The syntax must cover quantity, unit and size (`x2 pack (40item)`), picking a product or an item in one place, and typing quantity × price per unit to get the amount. Only the paid amount and the quantity are stored.

From "People and debts": the syntax must cover a debt transaction: category Debt, one person and the direction (out to the person or in from the person).

From "Categories": the category gives the direction, so the syntax needs no sign; the refund mark is valid only with an expense category; a category cannot be created from the line, only picked; a line with no category is money out.
