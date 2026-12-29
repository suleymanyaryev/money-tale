# 01: Put the prototypes away

**What to build:** The two prototypes of this spec are kept as primary sources outside the milestone's branch, and the app's own code holds none of them. The reader test (`../prototype/`) and the look (the folders named `prototype-scan` under `src/features/transactions`, `src/features/settings` and `src/shared`, with their two hooks marked `PROTOTYPE` in the add pane and the settings page) go to a branch `prototype/receipt-scanning` made from the tip of the milestone's branch. On the milestone's branch the three folders and the two hooks are removed. `../prototype/reader.ts`, `run.ts` and `RESULTS.md` stay on both, since the spec points at them.

Nothing of the prototype is committed today: the three folders are untracked and the two hooks are unstaged edits. The same working tree holds other uncommitted changes that are not the prototype's.

Spec: `../spec.md` (the list "Beside this file").

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] A branch `prototype/receipt-scanning`, made from the tip of the milestone's branch, holds in one commit only the three `prototype-scan` folders and the two hooks (the edits of `add-pane.tsx` and `settings-page.tsx`) as they are now. The commit says it is a prototype and names this spec
- [ ] The other uncommitted changes of the working tree (`.gitignore`, `GLOSSARY.md`, `docs/`, `.scratch/`) are not in that commit and are still in the working tree of the milestone's branch afterwards
- [ ] On the milestone's branch no file or import named `prototype-scan` is left, and no line marked `PROTOTYPE` in the add pane or the settings page
- [ ] With and without `?variant=` in the address, the Transactions and Settings pages look and work as before the prototype
- [ ] `../spec.md` names the branch where it speaks of the look
- [ ] No receipt photo and no key is in either branch: `docs/receipts/` stays ignored and `../prototype/out/` stays ignored
- [ ] `../prototype/.gitignore` also ignores `names.json` and any backup file put beside the script, since ticket 02 fills them with my real names
- [ ] `pnpm typecheck` passes, and `pnpm knip` reports nothing new
