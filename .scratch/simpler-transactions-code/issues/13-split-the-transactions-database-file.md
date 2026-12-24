# 13: Split the transactions database file

**What to build:** nothing visible. The database code of transactions, over 1,000 lines in one file, becomes three: the queries, the reading and writing of rows and their links, and the rules.

Spec: `../spec.md` ("The split of the database file"; user story 41).

**Blocked by:** 06 (Store that a rate was typed), 07 (One way to delete)

**Pull request:** G

**Status:** resolved

- [x] Queries, rows with their links, and rules each have a file. Code is moved, not rewritten
- [x] The rules of adding and of changing stay two separate functions
- [x] No file passes on the exports of another. Every import names the file it needs
- [x] There are no import cycles
- [x] Existing tests change only in imports and mocks, and stand beside the file they test
- [x] The architecture document describes the files as built
- [x] `pnpm check` passes

## Comments

- The files are `transaction-queries.ts`, `transaction-rows.ts` and `transactions.ts` (the rules). `setGivenLinks` stayed with the rules: it takes a `TransactionDraft`, so in the rows file it would have imported the rules back.
- `transaction-rows.ts` has no test file: it is tested through the functions of the files that use it.
- A page test now mocks `@/db/transaction-queries` for queries and `@/db/transactions` for writes.
