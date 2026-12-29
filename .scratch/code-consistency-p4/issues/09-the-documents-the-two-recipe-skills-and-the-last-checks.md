# 09: The documents, the two recipe skills, and the last checks

**What to build:** The rules of this piece are written where an agent and a reviewer will find them, two recipe skills name their reference files, and the whole branch is checked. See "Documents" in `../spec.md`.

**Blocked by:** 01, 02, 03, 04, 05, 06, 07, 08

**Status:** resolved

## Acceptance criteria

- [x] **`CODING_STANDARDS.md`** gains, each as one short rule with its reason: a live read is `undefined` until answered and is never drawn as an empty list; a command that cannot run says so with `usable` and never returns early in `run`; a delete that is not allowed is a disabled button with its reason beside it, from a pure `whyNotDelete` that the command reads too, and the database still refuses; a change to a store written in more than one place is one named function; a new text is a sentence with a capital and a full stop.
- [x] **`docs/architecture.md`** says: the name of the hook of a feature's commands and that every command of a feature is in its command file; that every feature exports its group for Settings; where `whyNotDelete` lives. What tickets 05 and 08 wrote there is read again against the merged code.
- [x] **The skill "add an entity"** names `src/db/named-lists.ts` and its test as the reference, and says what to take from them: the name check, the free-name check, what a merge returns, camelCase out of a query, and the list in the schema test for a released table. No code is pasted in.
- [x] **The skill "add a page with a list and a pane"** names the wallets feature as the reference, with the shared parts of piece 3 (`ListRow`, `BackToList`, the merge part, a request) and of this piece (`whyNotDelete`, the command file). No code is pasted in.
- [x] Both skills are written with the skill `writing-for-agents`, and each is listed where the present skills are listed.
- [x] **Every and no, on the merged branch.** Each of these is searched again and holds, or the hit is named in the answer as staying with its reason:
  - no call that registers commands in a feature outside a command file;
  - no `run` in a command file that returns early;
  - no `parent_id` outside `src/db`;
  - one function named `checkedName` and one named `assertNameFree`;
  - no `moved` read from a merge;
  - no read of a store of `pwa` outside `pwa`;
  - no `?? []` after a live read on the way to something drawn;
  - no change to a store written in more than one place.
- [x] **Issue #92.** Each of its nine acceptance criteria is walked in the built app, or in a test that presses what a user would, and the result is written in the answer for the pull request.
- [x] `pnpm check` passes. `pnpm build && pnpm e2e` passes, since buttons that e2e may press changed.
- [x] No change to `GLOSSARY.md`, no ADR, and no lint rule.

## Notes

- The changelog session with the user comes after this ticket, as the spec's "Further Notes" say. This ticket adds no line.
- `/retro` runs after the piece.
- The skill `add-a-form` is the model for a recipe skill.

## Answer

Written: the five rules under "One way for each" in `CODING_STANDARDS.md`; in `docs/architecture.md` the command hook and command file, the Settings groups and `whyNotDelete`; the skills `.claude/skills/add-an-entity` and `.claude/skills/add-a-list-page`. They sit beside `add-a-form`, and the repo lists skills nowhere else. The sentences of tickets 05 and 08 hold. The list-page skill takes "Merge into" from `items`, as `wallets` has none.

One fix in the code. The second WebKit run failed `prefix-keys.test.ts` ("arming the app moves nothing"), and then 7 of 12 repeats: since ticket 04 the total of the add pane waited for a query that asks for no row, and "Clear" jumped 176px when it came. With no stored row to read, the pane now waits for nothing (`add-pane.tsx`, test in `add-pane.test.tsx`), and 16 of 16 repeats pass.

Every and no:

- Command registrations outside a command file: only `useButtonCommand` in seven components, each with its key listed by `onlyListed` in the command file. They stay: the command presses a button that only that part of the page has.
- No `run` returns early. No `parent_id` outside `src/db`. One `checkedName`, one `assertNameFree`. No `moved` from a merge. No store of `pwa` read outside it (`requestPersistentStorage` is still exported for `main.tsx`, see ticket 08).
- `?? []` that stays on the way to something drawn: the transactions and categories of `debts/chosen-person.tsx` (the history, the "Nothing owed in" lines and the options of a forgive form come a moment later, with no words for "none"); the matched rows in `use-matches.ts` and the price in `use-purchases.ts` (both come a moment later); the lists of `transactions-page.tsx` (the page draws nothing until they are read). The rest reach only `usable`, an effect or whether a form may open.
- Not a `?? []`, seen and not changed: `main-currency-settings.tsx` reads `?.length ?? 0`, so the currency can be chosen for a moment before it locks.
- Store changes written twice that stay: `{ selected, editing: undefined }` in `entered-grid.tsx` is not `selectCell`, which also unfolds the open receipt. In `shared`, which the spec's rule of a feature's `utils` does not cover, `armed: false` of the command store and `pending` and the active pane of the pane store are written more than once.

Issue #92, in the built app in Chrome, with tests that were not kept:

1. "New wallet" from the palette on Transactions, Settings and Debts, and at the phone width: Wallets with the empty form, the cursor in Name.
2. First wallet chosen: "Move wallet up" not offered (and "down" not for the last).
3. The three theme commands changed the theme, "Exit profile" led to the profile choice, "Update Money Tale now" was offered only while an update waited and applied it.
4. Settings: the same text as on `main`, and the same pictures byte for byte (1280 light and dark, 390).
5. People: "None" never showed while choosing entries with transactions (the watch did see it for one with none).
6. An item with transactions: Delete disabled, its reason beside it, "Delete item" not offered.
7. A person with transactions: the same.
8. "white_bread" refused at Name, the cursor still there, nothing saved.
9. Merge and Undo of a category, an item, a product, a unit and a person: the lists, the products and the rows of Transactions came back as before.

Also walked: "Date back", "Date forward" and "Clear entered" from Wallets open Transactions and act, and keep the filters on Transactions. Receipts opened one after another, by their button, from the list and from the palette, left the cursor in the quick line. The profile choice starts, its three keys work, and nothing `main.tsx` imports statically reaches `src/db/database.ts`. "New category" from another page leaves the cursor in the list, as on `main`.

Checked after the fix: `pnpm check` passes (5252 tests, 914 story tests), `pnpm test:fast` 5252 pass, `pnpm e2e` 59 pass and 1 is skipped, `pnpm e2e:webkit` 60 pass.

Left: `app-shell.test.ts` ("opens and saves with no connection") failed once in WebKit and passed 8 repeats. It reads "Stored on this device since" before it has loaded. Read from the code: `main` draws that row the same way, so it is not of this spec.

