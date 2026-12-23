# 09: Quick with 20,000 transactions

**What to build:** The search stays quick with years of history.

Spec: `../spec.md` (Testing Decisions: Speed; Database functions: Find; user story 39).

**Blocked by:** 02 (The total, and transfers, fees and receipts among the matches), 03 (Filter by dates, amount and period), 04 (Work through the "to finish" list)

**Status:** ready-for-agent

- [ ] A repeatable run fills the built app with 20,000 transactions that have names, notes, tags, people, receipts and transfers; it is not part of `pnpm check`, and no test-only code ships in the app
- [ ] In Chrome, list and total show within 200 ms of the last key for: text, one name, several filters together, and a search that matches nearly everything
- [ ] Moving through the list, and an edit while a search is on, stay quick in the same database
- [ ] The numbers, before and after any fix, are written in this ticket under Comments
- [ ] A plain month opens no slower than before the milestone
