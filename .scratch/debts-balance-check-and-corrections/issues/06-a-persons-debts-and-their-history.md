# 06: A person's debts and their history

**What to build:** The chosen person on the Debts page shows where we stand and how it came to be: each balance in words, and every **Debt transaction** with the word lent, got back, borrowed or paid back and the balance after it. The People tab points to it.

Spec: `../spec.md` (Database functions: debts, "Debt transactions of a person"; The People list and the person's page, "The words and the running balance"; Settled with variant B, 2, 6, 7 and 9; user stories 59 to 66). The look is variant B of the prototype (branch `prototype/m09-debts`).

**Blocked by:** 05

**Status:** ready-for-agent

- [ ] A query gives all debt transactions of one person with date, entering order, counted amount and currency, wallet and note
- [ ] The words and the running balance are one pure function over them, in date and entering order, per currency, written test-first: lent, got back, borrowed, paid back; "got back 300, borrowed 200" and "paid back 200, lent 50" when a line crosses zero; a USD line never changes the TMT balance; two lines of one day keep entering order
- [ ] Pane 2 shows the person's name, a link "Open in People", and one line per balance in words ("Ali owes you 300.00 TMT", "You owe Guests 20.00 USD")
- [ ] "Debt transactions" is a table with Date, What (the word or words with their amounts), Amount (signed, with its currency), Note and Balance after (in words), newest first
- [ ] The rows of the table are not opened
- [ ] On the People tab, the pane of a person with any debt transaction gains one line per balance in words, or "Nothing owed", as a link to that person on the Debts page; the list and "Latest transactions" stay as they are
- [ ] A person whose balances are all zero is not in the list of the Debts page but opens there from the People tab, with the whole history and "Nothing owed"
- [ ] A person with debt transactions is refused for deletion, as any person in use is
- [ ] Stories: the chosen person with one balance, with two currencies and a crossing in the history, and at zero
