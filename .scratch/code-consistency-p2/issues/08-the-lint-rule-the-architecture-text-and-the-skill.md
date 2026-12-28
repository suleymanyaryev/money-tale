# 08: The lint rule, the architecture text and the skill "add a form"

**What to build:** A fourth way to report a failed write fails `pnpm check`, and an agent that adds a form finds the conventions and the reference files. See "Lint" and "Documents" in `../spec.md`.

**Blocked by:** 02, 03, 04, 05, 06, 07

**Status:** resolved

## Acceptance criteria

- [x] **The rule is shown to the user before it is added**, as the audit's decisions say: its selector, its files and its message.
- [x] **The rule.** `instanceof IntegrityError` and `instanceof NameTakenError` are refused in `src/features`, `src/app` and `src/routes`, by `no-restricted-syntax` in the manner of piece 1's rule. The message names the three ways: `attempt`, the form save helper and the helper for an edit in place.
- [x] **No exception.** `pnpm check` passes with no disabled line. A search of the whole merged branch finds `instanceof IntegrityError` and `instanceof NameTakenError` only in `src/shared` and in the two places in `src/db` that stay (categories, many transactions).
- [x] **Proved once by hand:** an `instanceof IntegrityError` typed into a feature file fails lint with the message, and is taken out again.
- [x] **Every "every" and "no" of the spec, searched again on the merged branch:** no hand-written red `role="alert"` paragraph outside `shared/ui`, except the reason of "Create product" and the refused-change box; every react-hook-form form calls `clearErrors()` with no names, except the single-field forms (rename profile, the password form); every submit button of a react-hook-form form on a stored row is disabled while saving. What is found is fixed here or named in the answer as staying, with the reason.
- [x] **`docs/architecture.md`** says: the three ways to report a failed write and where each helper is; `FieldError` and the `error` prop of the four field primitives; the form conventions of the spec.
- [x] **The skill "add a form"** sits with the project's other skills, written with the `writing-for-agents` skill. It names the reference files (one form that is the pane, one opened form) and the section of `docs/architecture.md`, and pastes no code.
- [x] `e2e` was searched for the changed texts, and `pnpm check` passes.

## Notes

- After this ticket comes the changelog session with the user, then `/retro`.

## Answer

The user agreed to the rule on 2026-12-28. It is a block of its own in `eslint.config.js` for `src/features`, `src/app` and `src/routes`, without the test files, as in piece 1. A later block replaces the options of an earlier one, so piece 1's entries moved to a constant that both blocks use. A temporary file in the wallets feature failed on both error classes and still on piece 1's rules, and was taken out.

"Failed writes" and "Forms" in `docs/architecture.md` hold the rules, and the skill is `.claude/skills/add-a-form`.

**The searches on the merged branch**

- `instanceof` of the two errors: only `attempt`, `undo`, `saveForm` and `refusalOf` in `src/shared`, and the two places in `src/db`.
- `role="alert"` outside `FieldError`: "Create product", the refused-change box, and the data-not-opened page, which is no field's refusal.
- `clearErrors` with a name: only rename profile and the password form.
- Submit buttons: every form that saves through `saveForm` uses `busy`. New profile and the password form, which are on no stored row, use `disabled`.

**What stays:** the delete-profile dialog and the first start question keep `useState`, so typing or choosing there does not clear their message.

Closing a form while it saves is older than this piece and is written down in `.scratch/interface-backlog/issues/24-closing-a-form-while-it-saves.md`.
