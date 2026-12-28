# 01: Three defects: undo of a category merge, "a event", undo of archiving a wallet

**Type:** task

**Category:** bug

**Status:** resolved

**Blocked by:** None

Piece 0 of `../audit.md`: D1, D3 and D5. The other defects belong to pieces 2, 3 and 4.

The Undo message stays for 6 seconds, longer only while its button has the focus. So D1 and D5 need a quick second step, in the same window or in another one.

## Acceptance criteria

- [x] **D1, undo of a category merge moves back only what still has the kept category.** "Eating out" has two transactions, and "Food" and "Home" exist. Merge "Eating out" into "Food", then set the Category cell of one of the two to "Home" while the message still shows. Undo brings "Eating out" back with the other transaction. The changed one stays in "Home". Today it goes to "Eating out" too.
- [x] **D3, the Events tab says "an event".** With no event chosen, the pane says "Choose an event." With an event chosen and Merge pressed, the empty "Merge into" field says "Choose an event". Today both say "a event". The other tabs keep "a person", "a tag", "a shop" and "a unit".
- [x] **D5, a refused undo of archiving a wallet says why.** Archive the empty wallet "Card" in one window. While its message shows, bring "Card" back and delete it in a second window. Undo in the first window says "Not undone. This no longer exists. It may have been deleted in another tab." Today it says "Could not undo."

## How

- **D1:** `mergeCategory` returns `{ row, move }`, where `move` holds `keptId` and `transactionIds`, as `mergeItem` does. `restoreCategory(row, move)` moves a transaction only if it still has `keptId`. This is also the shape that entry 10 of the audit settles for every merge.
- **D3:** one pure function in `src/features/lists/logic/entries.ts` puts the article before the noun, and both places use it. "Unit" starts with a vowel but takes "a".
- **D5:** `archiveWithUndo` in `src/features/wallets/utils/wallet-actions.ts` wraps its undo in `undo(...)`, as the category one does.

## Tests, one failing first for each defect

- **D1:** `src/db/categories.test.ts`, on real SQLite, beside the present undo tests. The mocks in `categories-page.test.tsx` take the new shape.
- **D3:** `src/features/lists/pages/events-page.test.tsx` for both texts. `units-page.test.tsx` gets "Choose a unit.", which passes today and guards the exception.
- **D5:** `src/features/wallets/pages/wallets-page.test.tsx`, with `unarchiveWallet` refused by the `IntegrityError` that `src/db` throws.

## Changelog, under Fixed

- Undoing a category merge no longer moves back a transaction that was given another category after the merge.
- The Events tab says "Choose an event", not "Choose a event".
- When archiving a wallet cannot be undone, the message says why.

## Answer

- **D1:** `mergeCategory` returns `{ row, move }`, and `restoreCategory(row, move)` moves back only the transactions that still have `move.keptId`.
- **D3:** `withArticle` in `src/shared/names/with-article.ts` writes "an event" and "a unit". The empty pane and the "Merge into" field use it.
- **D5:** the undo of archiving a wallet runs through `undo(...)`.

Each fix has a test that failed before it. The two-window scenario of D5 is tested with a refused `unarchiveWallet`, not in two real windows.

## Comments

2026-12-28: the review found the same slip in the quick line: `^ 40` said "needs a event name". The user agreed to fix it here too. `withArticle` moved from the lists feature to `src/shared/names`, and the search line uses it in place of its own copy of the rule. The changelog line for D3 names both places.
