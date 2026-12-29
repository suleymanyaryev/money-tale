---
name: add-a-list-page
description: Add a page with a list and a pane. Use when adding a page that lists rows and shows the chosen one beside them, or a part of such a page, such as its commands, its Delete or its "Merge into", for the reference files to copy.
---

The reference is the `wallets` feature, `src/features/wallets`.

1. **Read** "Features", "Worked example", "Requests" and "Failed writes" in `docs/architecture.md`, and "One way for each", "Keys" and "Tabs" in `CODING_STANDARDS.md`.

2. **Copy the page**: `pages/wallets-page.tsx` for the panes, the pane that takes the keyboard on entry and the `BackToList` of pane 2; `components/wallet-list.tsx` and `wallet-row.tsx` for the `ListRow` and its keys; `stores/chosen-wallet.ts` with `utils/choose-wallet.ts` for the chosen row.

3. **Copy the pane** as far as the page needs it:
   - the form: the skill `add-a-form`
   - the buttons of the row: `components/wallet-action-bar.tsx`, with `utils/wallet-actions.ts` for the write and its Undo
   - Delete: `logic/wallet-uses.ts` (`whyNotDelete`), `hooks/use-wallet-uses.ts` (the query of the chosen row only)
   - a button or key that asks another part to open: `stores/count-request.ts`, `utils/request-count.ts`, `components/wallet-count.tsx`
   - "Merge into", which wallets has not: `src/features/items/components/item-action-bar.tsx`, on `src/shared/panes/merge-into.tsx`

4. **Copy the command file**, `commands.ts` with `commands.test.tsx`: `usable` for each command, and "New …" from another page.

5. **Mount it**: `index.ts`, `src/routes/wallets.tsx`, the section in `src/app/sections.ts` and the command hook in `src/app/app-shell.tsx`.

6. **Test** as `pages/wallets-page.test.tsx` and `components/wallet-pane.test.tsx` do, with the pane's visual states in `wallet-pane.stories.tsx`.

Done when the list and the pane work by keyboard, by click and at the phone width, and each command is left out of the palette while it would do nothing.
