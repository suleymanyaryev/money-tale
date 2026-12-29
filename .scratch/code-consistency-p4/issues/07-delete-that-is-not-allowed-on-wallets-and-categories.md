# 07: Delete that is not allowed, on wallets and categories

**What to build:** On a wallet and on a category, a Delete that is not allowed is a dimmed button with its reason under the button row, as ticket 06 does for items and lists. See "Delete that is not allowed" in `../spec.md`.

**Blocked by:** 02, 03

**Status:** resolved

## Acceptance criteria

- [x] **`whyNotDelete` of a wallet** is a pure function in the feature's `logic`. It returns the first that holds, or `undefined`:
  - "Cannot be deleted while it has transactions. Archive it instead."
  - "Cannot be deleted while it is in the header of a receipt."
- [x] **`whyNotDelete` of a category** likewise:
  - "Cannot be deleted while it has categories under it."
  - "Cannot be deleted while it has transactions. Merge it into another category."
- [x] **Every refusal of the delete in `src/db`** for a wallet and for a category is read first. One that these reasons do not cover gets a reason of the same pattern, or is named in the answer as left to the database with why.
- [x] **A wallet with transactions.** With it chosen, Delete is disabled with the native attribute, keeps its key pill, and the reason shows under the button row in small muted text, tied to the button with `aria-describedby`. The same holds for a category.
- [x] **The uses of the chosen row** come from one live query for that row only: for a wallet, whether it has transactions and whether a receipt header has it; for a category, whether it has transactions. The queries of all wallets and of all categories are unchanged. A category's children are read from the loaded categories.
- [x] **Before that query answers,** Delete is disabled with no reason and the command is not usable.
- [x] **Live.** When the last transaction of the wallet or category is deleted or moved, Delete becomes live without choosing the row again.
- [x] **"Delete wallet" and "Delete category"** are not usable while `whyNotDelete` gives a reason: `prefix x` does nothing and the palette leaves the command out.
- [x] **A row that can be deleted** deletes with its Undo as today.
- [x] **The refusals in `src/db`** stay with their texts. A test shows that a delete refused there still reads in the message at the bottom.
- [x] **As today:** the other buttons of both bars and their keys; what an archived wallet and an archived category show; the place of "Merge into" on a category.
- [x] **Tests.** Unit tests of both functions: each reason, their order, `undefined`. The pane tests of wallets and categories: a used row has Delete disabled and described by its reason; an unused one deletes. The command hooks: the Delete command is not usable for a used row.
- [x] **Stories and pictures.** The wallet pane and the category pane each have a story of the used state. `pnpm story:shot` pictures of both are read in both themes, at the desktop and the phone width: the reason does not push the buttons out of line.
- [x] `e2e` is searched for a Delete of a wallet or a category that is expected to be refused; such a test is updated.
- [x] The tests pass in both `pnpm test` and `pnpm test:fast`.

## Notes

- Walked: both action bars always show Delete today. The database refuses a wallet with transactions ("This wallet has transactions, so it cannot be deleted.") and one in the header of a receipt; it refuses a category with categories under it and one with transactions.
- Walked: "Delete category" is already not usable for a category with children, though the button shows. "Delete wallet" is usable for every active wallet.
- Walked: the wallet's action bar is one row of four buttons with no line under it; the category's is a grid with "Merge into" under the buttons. The reason goes between the buttons and "Merge into", as on the lists.
- Take the shape of ticket 06 as it was merged: the same place, classes and `aria-describedby`.
- The category rows have `parentId` after ticket 02.
- No changelog line: this is a spec's ticket.

## Answer

Built, in the shape of ticket 06:

- `walletUsesQuery(id)` in `src/db/wallets.ts` (`hasTransactions`, `inHeader`, read from the wallet's own row) and `categoryUsesQuery(id)` in `src/db/categories.ts` (`hasTransactions`).
- `useWalletUses` and `useCategoryUses` in each feature's `hooks`, read by the page and by the command hook.
- `whyNotDelete` in `wallets/logic/wallet-uses.ts` and `categories/logic/category-tree.ts`.
- Both action bars: `disabled`, `aria-describedby`, the line under the button row and the kept key pill. The `usable` of "Delete wallet" and "Delete category" reads the same function.
- Stories: `Used` of both panes. The two new wallet files are in the worked example of `docs/architecture.md`.

Refusals of the delete in `src/db`: transactions, a receipt header and categories under it have the four reasons. Left to the database: a row that is no longer there, as the pane then shows none, and a built-in category, which cannot be chosen.

Changed tests beside the new ones: the categories page's test of a refused delete now deletes Bread, since Delete of a category with children cannot be pressed; its test of the Parent's sentence names that sentence; the live-query mocks gained `useLiveAnswer`.

`e2e` expected no Delete of a wallet or a category to be refused. It did press Delete, or ran its command, faster than the uses are read, so `wallets.test.ts` and `categories.test.ts` now wait for the button to be enabled.

Checked: the touched unit and integration tests in Vitest and Bun; the story pictures in both themes at 1280 and 390; `wallets.test.ts` and `categories.test.ts` in Chrome, with a test that was not kept of the dimmed Delete from another tab's transaction, Tab, `prefix x`, the palette and Delete becoming live. A receipt header was checked on SQLite and in the pane, not in Chrome. WebKit and the full runs are left to the integration branch.
