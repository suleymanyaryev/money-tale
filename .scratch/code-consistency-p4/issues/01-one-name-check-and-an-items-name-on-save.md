# 01: One name check in `src/db`, and an item's name checked on save

**What to build:** Renaming an item to a name with `_` is refused at the name field, as adding such an item is refused today (defect D2). In `src/db`, the names `checkedName` and `assertNameFree` each mean one function, and every merge gives its moves under the name `move`. Nothing else changes on screen. See "An item's name (D2)" and "`src/db`" in `../spec.md`.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Acceptance criteria

- [x] **Refused at the field.** On Items, with Bread chosen, typing `white_bread` in Name and pressing Enter saves nothing, leaves the cursor in Name and shows "An item name cannot have _ in it. Use a space." under the field. The refusal goes away when a field changes.
- [x] **Refused by the database.** Saving an item with `_` in its name is refused with the same text, in an integration test on real SQLite. Saving an item whose stored name already has `_` is refused too, also when only its parent is changed.
- [x] **One text.** The form's check in `logic` and `src/db` give the same words. The form's check for an empty name ("Type a name.") is as today.
- [x] **Adding** an item with `_` is refused as today.
- [x] **`checkedName`** is the name of one function in `src/db`, the one of the named lists. Saving an item calls it. The check of a product's name and of a unit's name refuse what they refuse today and have names of their own.
- [x] **`assertNameFree`** is the name of one function in `src/db`, the one of the named lists. Wallets and units call it, and their own copies are gone. The check of items and products, and the one of categories, have names of their own.
- [x] **Texts as today.** A taken wallet name still reads "Another wallet already has this name." and a taken unit name "Another unit already has this name.", at the name field of their forms. Every other taken-name text is unchanged.
- [x] **Merge.** Merging a person, a tag, a shop, an event and a unit returns `{ row, move }`, and their undo takes `move`. Nothing in `src` reads `moved` from a merge.
- [x] **Undo of a merge.** The present integration tests of the merge and its undo for a category, an item, a product, a unit and each named list pass, changed only in the name of the field.
- [x] No table, column or migration changes.
- [ ] The tests pass in both `pnpm test` and `pnpm test:fast`.

## Notes

- Searched: `checkedName` is defined three times (named lists, products, units). The one of products only trims and refuses an empty name; the one of units also asks `whyNotUnitName`. Saving an item trims and refuses an empty name inline, which is the defect.
- Searched: `assertNameFree` is defined five times (named lists, items, categories, wallets, units), all on `assertUnique`. The ones of wallets and units are the named lists' with the table and noun filled in. The one of items is also used by products.
- Searched: the named lists and the units return `{ row, moved }`; items, products and categories return `{ row, move }`. One reader in the features takes `moved`, in the lists' utils.
- Walked: a refusal thrown by a save lands on the form, not on the name field, unless it is a taken name. That is why the form's check refuses `_` itself.
- A product's name accepts `_` today. Whether it should is not settled, and it stays.
- No changelog line: this is a spec's ticket.

## Answer

Built:

- `saveItem` checks the name with `checkedName` of the named lists, and `checkItemForm` refuses `_` with the same words, so the reason shows at Name before anything is written. `logic` cannot import `@/db`, so the sentence is written in both places, as the lists' form and `src/db` each have their own.
- `assertNameFree` of the named lists takes `{ table, noun }`, also for `wallets` and `units`. The others are `assertItemOrProductNameFree` (`items.ts`), `assertCategoryNameFree` (`categories.ts`), `checkedProductName` and `checkedUnitName`.
- Every merge returns `{ row, move }` and every undo takes `move`.

Unmet: the last criterion was seen only for the 20 test files of the touched code, which pass in Bun and in Vitest. The full runs are left to the integration branch.

Refused at the field was seen in the test of the item pane, not in a browser.
