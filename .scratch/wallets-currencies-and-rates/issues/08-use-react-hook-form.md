# 08: Use react-hook-form for the wallet and rate forms

**What to build:** The wallet form and the rate form use react-hook-form instead of their own state for values, errors, edited fields and resetting, so that later features do not each repeat that code. Nothing changes for the user.

Spec: `../spec.md` (Where the code lives). Decided by the user on 2026-12-20, after tickets 01 to 07.

**Blocked by:** 07 (Prove the milestone offline and close it)

**Status:** ready-for-agent

- [ ] The rate form is converted first. If react-hook-form does not work with React Compiler or the lint rules without disabling either, the work stops there and is reported
- [ ] The wallet form is converted the same way
- [ ] The rules stay pure functions in `logic`, with their unit tests. zod and `@hookform/resolvers` are not added
- [ ] A field I have not edited still follows a change from another tab, saving does not revert that change, and typed text is never lost
- [ ] The start date of a rate still follows today until I pick one, and Cancel still starts the form fresh
- [ ] Errors still show beside their field and are read out with it, a used name still shows at the name, and a failed save still says so and can be tried again
- [ ] Focus and the keyboard work as before
- [ ] The existing tests and stories of both forms pass with their expectations unchanged
- [ ] Choosing the main currency, which saves on click, stays as it is
- [ ] `docs/architecture.md` says when to use react-hook-form, where the rules live, and that places that save while typing do not use it
- [ ] `docs/planning/preferred-tech-stack.md` says that zod and `@hookform/resolvers` wait for data from outside the app
- [ ] `pnpm check` passes, and `pnpm build && pnpm e2e` passes
