# 09: The documents, the two recipe skills, and the last checks

**What to build:** The rules of this piece are written where an agent and a reviewer will find them, two recipe skills name their reference files, and the whole branch is checked. See "Documents" in `../spec.md`.

**Blocked by:** 01, 02, 03, 04, 05, 06, 07, 08

**Status:** ready-for-agent

## Acceptance criteria

- [ ] **`CODING_STANDARDS.md`** gains, each as one short rule with its reason: a live read is `undefined` until answered and is never drawn as an empty list; a command that cannot run says so with `usable` and never returns early in `run`; a delete that is not allowed is a disabled button with its reason beside it, from a pure `whyNotDelete` that the command reads too, and the database still refuses; a change to a store written in more than one place is one named function; a new text is a sentence with a capital and a full stop.
- [ ] **`docs/architecture.md`** says: the name of the hook of a feature's commands and that every command of a feature is in its command file; that every feature exports its group for Settings; where `whyNotDelete` lives. What tickets 05 and 08 wrote there is read again against the merged code.
- [ ] **The skill "add an entity"** names `src/db/named-lists.ts` and its test as the reference, and says what to take from them: the name check, the free-name check, what a merge returns, camelCase out of a query, and the list in the schema test for a released table. No code is pasted in.
- [ ] **The skill "add a page with a list and a pane"** names the wallets feature as the reference, with the shared parts of piece 3 (`ListRow`, `BackToList`, the merge part, a request) and of this piece (`whyNotDelete`, the command file). No code is pasted in.
- [ ] Both skills are written with the skill `writing-for-agents`, and each is listed where the present skills are listed.
- [ ] **Every and no, on the merged branch.** Each of these is searched again and holds, or the hit is named in the answer as staying with its reason:
  - no call that registers commands in a feature outside a command file;
  - no `run` in a command file that returns early;
  - no `parent_id` outside `src/db`;
  - one function named `checkedName` and one named `assertNameFree`;
  - no `moved` read from a merge;
  - no read of a store of `pwa` outside `pwa`;
  - no `?? []` after a live read on the way to something drawn;
  - no change to a store written in more than one place.
- [ ] **Issue #92.** Each of its nine acceptance criteria is walked in the built app, or in a test that presses what a user would, and the result is written in the answer for the pull request.
- [ ] `pnpm check` passes. `pnpm build && pnpm e2e` passes, since buttons that e2e may press changed.
- [ ] No change to `GLOSSARY.md`, no ADR, and no lint rule.

## Notes

- The changelog session with the user comes after this ticket, as the spec's "Further Notes" say. This ticket adds no line.
- `/retro` runs after the piece.
- The skill `add-a-form` is the model for a recipe skill.
