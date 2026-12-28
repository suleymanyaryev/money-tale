# 10: The architecture text and the last checks

**What to build:** `docs/architecture.md` describes the shared parts of this piece and the shape of a request, so that the next dialog, list or request is made the same way. Every "every" and "no" of the spec is checked again on the merged branch, and the piece is closed.

**Blocked by:** 01, 02, 03, 04, 05, 06, 07, 08, 09

**Status:** ready-for-agent

## Acceptance criteria

- [ ] **`docs/architecture.md`, under what `shared` is:** `shared/ui` names `Dialog` and the bare input of `TextField`; `shared/panes` names `ListRow`, `BackToList` and the merge part. Each with what it is for in one clause, as the other lines there.
- [ ] **A section on requests** says: a request is a counter in a store, raised each time something is asked for, with a target beside it when more than one part could answer; Count is the example; a part that answers is open from the first ask after it was mounted. It names what is not a request: a boolean that stays up, the fields that wait in a queue, and a request that has to be kept until it is answered, such as the three of the transactions list.
- [ ] **A sentence each** says that a dialog is made from `Dialog` (the command palette is the exception), that a row of a list with a pane is a `ListRow`, that the phone Back button of a pane 2 is a `BackToList`, and that a text input without a label above it uses the bare input.
- [ ] The document's description of `shared/suggestions` still fits, and the wallets example still matches the files.
- [ ] **Every and no, on the merged branch.** Each is searched and holds, or the hit is named in this ticket's answer as staying:
  - Base UI's dialog is imported only in `shared/ui` and in the command palette.
  - No feature writes the row button with the Safari comment or the chosen look, except the transaction and receipt rows.
  - The mark that the start of a pane skips is written only in `shared/panes`.
  - No `input` in features repeats `TextField`'s classes.
  - No feature holds a merge store or an opener of its own.
  - Every key handler that reads the suggestion keys returns while composing.
- [ ] `CODING_STANDARDS.md` and `GLOSSARY.md` are unchanged, and there is no new ADR and no new lint rule.
- [ ] `pnpm check` passes on the merged branch. `pnpm build && pnpm e2e` and `pnpm e2e:webkit` pass.
- [ ] The spec's `Status:` is set to resolved once the changelog session with the user has been held.

## Notes

- The changelog session is held by the main session with the user, not by a subagent. Candidate lines are in the spec's "Further Notes".
- `/retro` runs after this piece.
