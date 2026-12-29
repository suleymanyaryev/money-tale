# 10: The architecture text and the last checks

**What to build:** `docs/architecture.md` describes the shared parts of this piece and the shape of a request, so that the next dialog, list or request is made the same way. Every "every" and "no" of the spec is checked again on the merged branch, and the piece is closed.

**Blocked by:** 01, 02, 03, 04, 05, 06, 07, 08, 09

**Status:** resolved

## Acceptance criteria

- [x] **`docs/architecture.md`, under what `shared` is:** `shared/ui` names `Dialog` and the bare input of `TextField`; `shared/panes` names `ListRow`, `BackToList` and the merge part. Each with what it is for in one clause, as the other lines there.
- [x] **A section on requests** says: a request is a counter in a store, raised each time something is asked for, with a target beside it when more than one part could answer; Count is the example; a part that answers is open from the first ask after it was mounted. It names what is not a request: a boolean that stays up, the fields that wait in a queue, and a request that has to be kept until it is answered, such as the three of the transactions list.
- [x] **A sentence each** says that a dialog is made from `Dialog` (the command palette is the exception), that a row of a list with a pane is a `ListRow`, that the phone Back button of a pane 2 is a `BackToList`, and that a text input without a label above it uses the bare input.
- [x] The document's description of `shared/suggestions` still fits, and the wallets example still matches the files.
- [x] **Every and no, on the merged branch.** Each is searched and holds, or the hit is named in this ticket's answer as staying:
  - Base UI's dialog is imported only in `shared/ui` and in the command palette.
  - No feature writes the row button with the Safari comment or the chosen look, except the transaction and receipt rows.
  - The mark that the start of a pane skips is written only in `shared/panes`.
  - No `input` in features repeats `TextField`'s classes.
  - No feature holds a merge store or an opener of its own.
  - Every key handler that reads the suggestion keys returns while composing.
- [x] `CODING_STANDARDS.md` and `GLOSSARY.md` are unchanged, and there is no new ADR and no new lint rule.
- [x] `pnpm check` passes on the merged branch. `pnpm build && pnpm e2e` and `pnpm e2e:webkit` pass.
- [x] The spec's `Status:` is set to resolved once the changelog session with the user has been held.

## Notes

- The changelog session is held by the main session with the user, not by a subagent. Candidate lines are in the spec's "Further Notes".
- `/retro` runs after this piece.

## Answer

`docs/architecture.md` names `Dialog` and `TextInput` under `shared/ui`, and `ListRow`, `BackToList` and "Merge into" under `shared/panes`. It says which is used where, with its exceptions, and has a new section, "Requests", with the debts forms as the case where the store also keeps which one is open. The line of `shared/suggestions` and the files of the wallets example still fit, so neither changed.

**Every and no**, searched in `src`:

- Base UI's dialog: `shared/ui/dialog.tsx` and `shared/commands/command-palette.tsx`.
- Safari comment and chosen row look in features, all staying: `transactions/components/list-row.tsx`, `transactions/components/receipt-row.tsx` and `transactions/utils/choose-transaction.ts`.
- `data-phone-back`: only `shared/panes` (`back-to-list.tsx` writes it, `list-panes.ts` reads it).
- No `input` in features repeats `TextField`'s classes. With looks of their own, staying: the product cell, the slip field, the cell editor, the chip field, the item field of "Create product" and the quick line. The other raw inputs are checkboxes and radios.
- No feature holds a merge store or an opener.
- Suggestion keys: the shared hook, the name-field hook, the quick line, the search line, the cell editor, the palette and the Tab branch of "Create product" all return, or do nothing, while composing.

`CODING_STANDARDS.md`, `GLOSSARY.md`, `docs/adr` and the lint config are as on `main`.

**Checks**, on the tip of the integration branch with this ticket's text:

- `pnpm check` passed: 5162 tests in 201 files, 900 story tests.
- `pnpm test:fast` passed: 5162. It logs "two children with the same key, `t1`" 45 times from `transactions-page.test.tsx`, as often as on `main`.
- `pnpm e2e` passed: 59, with 1 skipped (the private Safari window test, which is not for Chrome).
- `pnpm e2e:webkit`: the first run had 59 passed and 1 failed, `receipts.test.ts:138`, with `page.goto: The network connection was lost` on its first navigation. That test then passed 30 of 30 on this branch and 30 of 30 on `main`, and the second full run passed all 60.

The changelog session was held with the user, its lines are in `CHANGELOG.md`, and the spec is resolved.
