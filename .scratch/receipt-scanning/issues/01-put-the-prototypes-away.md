# 01: Put the prototypes away

**What to build:** The two prototypes of this spec are kept as primary sources outside the milestone's branch, and the app's own code holds none of them. The reader test (`../prototype/`) and the look (the folders named `prototype-scan` under `src/features/transactions`, `src/features/settings` and `src/shared`, with their two hooks marked `PROTOTYPE` in the add pane and the settings page) go to a branch `prototype/receipt-scanning` made from the tip of the milestone's branch. On the milestone's branch the three folders and the two hooks are removed. `../prototype/reader.ts`, `run.ts` and `RESULTS.md` stay on both, since the spec points at them.

Nothing of the prototype is committed today: the three folders are untracked and the two hooks are unstaged edits. The same working tree holds other uncommitted changes that are not the prototype's.

Spec: `../spec.md` (the list "Beside this file").

**Blocked by:** None (can start immediately)

**Status:** resolved

- [ ] A branch `prototype/receipt-scanning`, made from the tip of the milestone's branch, holds in one commit only the three `prototype-scan` folders and the two hooks (the edits of `add-pane.tsx` and `settings-page.tsx`) as they are now. The commit says it is a prototype and names this spec
- [ ] The other uncommitted changes of the working tree (`.gitignore`, `GLOSSARY.md`, `docs/`, `.scratch/`) are not in that commit and are still in the working tree of the milestone's branch afterwards
- [x] On the milestone's branch no file or import named `prototype-scan` is left, and no line marked `PROTOTYPE` in the add pane or the settings page
- [x] With and without `?variant=` in the address, the Transactions and Settings pages look and work as before the prototype
- [x] `../spec.md` names the branch where it speaks of the look
- [x] No receipt photo and no key is in either branch: `docs/receipts/` stays ignored and `../prototype/out/` stays ignored
- [x] `../prototype/.gitignore` also ignores `names.json` and any backup file put beside the script, since ticket 02 fills them with my real names
- [ ] `pnpm typecheck` passes, and `pnpm knip` reports nothing new

## Answer

The three `prototype-scan` folders are removed, and `add-pane.tsx` and `settings-page.tsx` are back to what they were: `git diff 1cda2bfd -- src` is empty, so the app's code is the same as before the prototype. That is also how "look and work as before" was checked; no pictures were taken.

`../prototype/.gitignore` ignores every `*.json` beside the script: `names.json`, `expected.json` and a backup under any of the app's file names.

Not met as worded:

- **The first two criteria.** All of the working tree, the prototypes included, was committed in `a8595bb4` before this ticket started, and `prototype/receipt-scanning` points at that commit. So the prototype has no commit of its own, and no uncommitted changes were left to keep. What they are for is met: the branch holds the three folders and the two hooks, and the other changes are on the milestone's branch. The prototype branch was not made or moved here.
- **`pnpm knip`.** Typecheck passes, but knip reports `../prototype/reader.ts` and `../prototype/run.ts` as unused files, so `pnpm check` stops there. It did so at `a8595bb4` too. The two files must stay, and an exception in `knip.jsonc` is the user's to allow.

`fake-yupek.png`, which stays on the prototype branch, is a drawn, made-up receipt, not a photo. gitleaks finds no key in `a8595bb4`.

- **After the build:** `../prototype/reader.ts` and `run.ts` were removed from this branch too, as ESLint cannot read them. They are on `prototype/receipt-scanning`, and `knip.jsonc` has no exception.
