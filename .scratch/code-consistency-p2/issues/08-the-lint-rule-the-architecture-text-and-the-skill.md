# 08: The lint rule, the architecture text and the skill "add a form"

**What to build:** A fourth way to report a failed write fails `pnpm check`, and an agent that adds a form finds the conventions and the reference files. See "Lint" and "Documents" in `../spec.md`.

**Blocked by:** 02, 03, 04, 05, 06, 07

**Status:** ready-for-agent

## Acceptance criteria

- [ ] **The rule is shown to the user before it is added**, as the audit's decisions say: its selector, its files and its message.
- [ ] **The rule.** `instanceof IntegrityError` and `instanceof NameTakenError` are refused in `src/features`, `src/app` and `src/routes`, by `no-restricted-syntax` in the manner of piece 1's rule. The message names the three ways: `attempt`, the form save helper and the helper for an edit in place.
- [ ] **No exception.** `pnpm check` passes with no disabled line. A search of the whole merged branch finds `instanceof IntegrityError` and `instanceof NameTakenError` only in `src/shared` and in the two places in `src/db` that stay (categories, many transactions).
- [ ] **Proved once by hand:** an `instanceof IntegrityError` typed into a feature file fails lint with the message, and is taken out again.
- [ ] **Every "every" and "no" of the spec, searched again on the merged branch:** no hand-written red `role="alert"` paragraph outside `shared/ui`, except the reason of "Create product" and the refused-change box; every react-hook-form form calls `clearErrors()` with no names, except the single-field forms (rename profile, the password form); every submit button of a react-hook-form form on a stored row is disabled while saving. What is found is fixed here or named in the answer as staying, with the reason.
- [ ] **`docs/architecture.md`** says: the three ways to report a failed write and where each helper is; `FieldError` and the `error` prop of the four field primitives; the form conventions of the spec.
- [ ] **The skill "add a form"** sits with the project's other skills, written with the `writing-for-agents` skill. It names the reference files (one form that is the pane, one opened form) and the section of `docs/architecture.md`, and pastes no code.
- [ ] `e2e` was searched for the changed texts, and `pnpm check` passes.

## Notes

- After this ticket comes the changelog session with the user, then `/retro`.
