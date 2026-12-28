# 04: The lint rule and the documents

**What to build:** Lint refuses a new copy of what tickets 01 to 03 moved, with a message that names the helper, and the documents say where these jobs live. See "Lint" and "Documents" in `../spec.md`, which shows the three selectors and their messages.

**Blocked by:** 01, 02, 03

**Status:** resolved

## Acceptance criteria

- [x] **The rule refuses a copy.** With `count.toLocaleString('en-US')` typed into a component of a feature, `pnpm eslint` on that file fails with the message that names the count helper and `@/shared/money`. The same holds for `toLocaleDateString` (the message names `shared/date`) and for `new Intl.Collator` (the message names the comparison in `shared/names`). The messages use the names the helpers got in tickets 01 to 03. The three trial lines are taken out again.
- [x] **It holds outside `src/shared` only.** The same three calls inside `src/shared` pass. Test files are left out, as in the present block.
- [x] **The present rules still hold.** A raw `<select>`, an input of type `date` and an `overflow-auto` class in a feature file still fail with their present messages: the three present selectors are in one list that both blocks use, because a later block replaces the options of an earlier one for the same file.
- [x] **No exception.** No new plugin, no `eslint-disable` for this rule anywhere, and no file left out by name.
- [x] **`docs/architecture.md`.** The lines for `shared/date`, `shared/names`, `shared/money` and `shared/lib` name what was added. One sentence says that dates, counts and the order of names are written only in `shared` and that lint checks it, also for a date format with one user.
- [x] **`CODING_STANDARDS.md`.** One sentence at the top says that a second way found in review is fixed together with its rule, as a lint rule when it is mechanical. Nothing else is added.
- [x] **The whole branch, checked again.** Against the merged work of tickets 01 to 03: no `toLocaleDateString`, `toLocaleString` or `Intl.Collator` outside `src/shared`; no `calendarDate(new Date())` outside `shared/date`; no hand-joined amount and code as one text outside `src/shared`; no inline `{ id: string; name: string }` in `src`.
- [x] `pnpm check` passes.

## Notes

- After this ticket is resolved and reviewed, the changelog session of the spec is held with the user. One candidate line: a rate's date now writes September as the browser does, like every other date.
- `/retro` runs after the piece, as the audit says.

## Answer

- The three selectors are in a second `no-restricted-syntax` block for the files outside `src/shared`. The three present ones are in one list, `browserControls`, that both blocks use.
- Each of the six was tried by hand in a feature component and failed with its message. The new three pass in `src/shared` and in a test file.
- The messages name the files (`@/shared/lib/count-text`, `@/shared/names/compare-names`, `@/shared/money/amount-text`), because those folders have no index.
- `docs/architecture.md` says "outside SQL" for the order of names, since lint cannot see the queries.
- The whole branch was searched again after the last merge, and `pnpm check` passes.
