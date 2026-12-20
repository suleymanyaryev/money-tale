# Reports in version 1

Type: grilling
Status: open
Blocked by: 03, 06, 07

## Question

Which questions must version 1 answer, and which recorded fields does each need?

Starting list: spending by category and by tag over a period; income against expense per month; balance per wallet; price history of a product. Check against the labels decided earlier: by place (`#home-ag` against `#home-dz`), by person, by event hashtag. How are amounts in several currencies added up?

From "Wallets, transfers, exchange and corrections": reports convert each transaction with its own stored rate; the total of all wallet balances uses today's rate. Transfers are never income or expense, fees are expenses in Commission, and corrections are their own line.

From "Products, quantity, units and price history": Price history is a page per item with a list and the last, lowest and highest price, grouped by comparable unit. Only its charts are open here. Refunds are left out of it; other currencies use the transaction's own rate.

From "People and debts": debt transactions are neither income nor expense. The totals "owed to you" and "owed by you" stand beside the wallets, converted with the current own rate. The debts list and the person page are settled there.

From "Categories": two levels, and a parent's total includes its children and its own lines; the colour is per top-level category; archived categories stay in reports; Commission is an ordinary expense; Transfer, Debt and Correction are neither income nor expense; "to finish" lines with no category count as money out.
