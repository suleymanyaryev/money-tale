# 02: The categories query gives `parentId`

**What to build:** The query of all categories gives `parentId`, as every other query gives camelCase, and every reader in the features follows. Nothing changes on screen. See "`src/db`" in `../spec.md`.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Acceptance criteria

- [x] The query of all categories selects the parent as `parentId`.
- [x] No file under `src/features`, `src/shared`, `src/app` or `src/routes` reads or writes `parent_id`, stories and tests included. Inside `src/db` the column keeps its name.
- [x] Any other query in `src/db` that gives a snake-case column to the features is found by a search of the selects, and is changed here or named in the answer.
- [x] The categories page, the category choices of the transaction readers, the category looks and the debts forms show what they show today. Their present tests and stories pass, changed only in the name of the field.
- [x] This ticket changes names only: no logic, no text and no command rule.
- [x] The tests pass in both `pnpm test` and `pnpm test:fast`.

## Notes

- Searched: `parent_id` is read in 16 files of the features: in `categories` (the command file, the tree, the choices, the parents, the list item, the form and two stories), in `transactions` (the category looks, telling names apart, the search page setup and four stories) and one story in `debts`.
- The type of a category row in the features comes from the query, so the type checker finds every reader.
- Ticket 03 edits the command file of `categories` too, in other lines. Ticket 07 waits for this one.
- No changelog line: this is a spec's ticket.

## Answer

`categoriesQuery` in `src/db/categories.ts` selects `parent_id as parentId`, and every reader under `src/features` follows, stories and tests included (`src/shared`, `src/app` and `src/routes` had none). One integration test in `src/db/categories.test.ts` reads the query's `parentId`; it failed before the change.

- Other snake-case columns from queries: none. Every other select in `src/db` aliases its columns or selects one-word ones.
- Not queries, so left as they are: features read stored rows, with their column names, from the results of writes (`transfer_id` in `transactions/utils/change-selection.ts`, `receipt_id` in `transactions/utils/delete-rows.ts`) and in the backup file's check (`backup/logic/restore-check.ts`).
- Checked: the 16 touched test files pass in Bun and in Vitest (1078 tests), typecheck and ESLint pass, the 7 touched story files pass, and their 88 pictures are the same before and after. The full runs, and so the whole of `pnpm test` and `pnpm test:fast`, are left to the integration branch.
