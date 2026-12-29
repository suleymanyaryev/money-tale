# 02: The categories query gives `parentId`

**What to build:** The query of all categories gives `parentId`, as every other query gives camelCase, and every reader in the features follows. Nothing changes on screen. See "`src/db`" in `../spec.md`.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Acceptance criteria

- [ ] The query of all categories selects the parent as `parentId`.
- [ ] No file under `src/features`, `src/shared`, `src/app` or `src/routes` reads or writes `parent_id`, stories and tests included. Inside `src/db` the column keeps its name.
- [ ] Any other query in `src/db` that gives a snake-case column to the features is found by a search of the selects, and is changed here or named in the answer.
- [ ] The categories page, the category choices of the transaction readers, the category looks and the debts forms show what they show today. Their present tests and stories pass, changed only in the name of the field.
- [ ] This ticket changes names only: no logic, no text and no command rule.
- [ ] The tests pass in both `pnpm test` and `pnpm test:fast`.

## Notes

- Searched: `parent_id` is read in 16 files of the features: in `categories` (the command file, the tree, the choices, the parents, the list item, the form and two stories), in `transactions` (the category looks, telling names apart, the search page setup and four stories) and one story in `debts`.
- The type of a category row in the features comes from the query, so the type checker finds every reader.
- Ticket 03 edits the command file of `categories` too, in other lines. Ticket 07 waits for this one.
- No changelog line: this is a spec's ticket.
