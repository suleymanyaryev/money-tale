# 04: Fix a debt transaction in its details

**What to build:** Choosing a **Debt transaction** in the day card opens details with its own set of rows, so every fact it has can be fixed and nothing it never has can be added.

Spec: `../spec.md` (The details pane; Database functions: transactions, "Changing a debt transaction" and "Changing an ordinary transaction"; choice 8; user stories 30 to 32).

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] The details of a debt transaction have the title Debt and the rows Person, Amount, Wallet, Date, Original amount, Tags and Note, and no others
- [ ] Amount is typed with its sign; no sign is refused in the row with the reason; a changed sign changes the direction
- [ ] Person takes exactly one person; none or two are refused with the reason
- [ ] The "stored" column says in words which way the money moved
- [ ] Wallet, date, tags, note and original amount change as on any row; a date change takes the list's rate for the new date
- [ ] A change that does not mention the direction keeps the sign
- [ ] A change of a debt transaction's category is refused by the database layer with the reason
- [ ] An ordinary transaction is refused Debt as its new category, in the details and in the database layer
- [ ] All of it works by keyboard, as the other details rows do
- [ ] Story: the details pane with a debt transaction
