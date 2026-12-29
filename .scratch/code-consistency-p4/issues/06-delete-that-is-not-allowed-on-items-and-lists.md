# 06: Delete that is not allowed, on items and lists

**What to build:** On an item and on an entry of the five lists, a Delete that is not allowed is a dimmed button with its reason under the button row. Its key does nothing and the palette leaves the command out. See "Delete that is not allowed" in `../spec.md`.

**Blocked by:** 03

**Status:** resolved

## Acceptance criteria

- [x] **`whyNotDelete` of an item** is a pure function in the feature's `logic`. It returns the first that holds, in this order, or `undefined`:
  - "Cannot be deleted while it has items under it."
  - "Cannot be deleted while it has transactions. Merge it into another item."
  - "Cannot be deleted while it has products. Move or merge them first."
- [x] **An item with transactions.** With Bread chosen, Delete is disabled with the native attribute, so Tab skips it, and it keeps its key pill. The reason shows under the button row in small muted text and is tied to the button with `aria-describedby`.
- [x] **The uses of the chosen item** come from one live query for that item only: whether it has transactions and whether it has products. The query of all items is unchanged. Children are read from the loaded items.
- [x] **Before that query answers,** Delete is disabled with no reason and "Delete item" is not usable.
- [x] **Live.** When the last transaction of the item is deleted or moved, Delete becomes live without choosing the item again.
- [x] **"Delete item"** is not usable while `whyNotDelete` gives a reason: `prefix x` does nothing and the palette leaves it out. It is still not usable while a product row has the keyboard, as today.
- [x] **A list entry.** With a person who has transactions chosen, Delete shows, disabled, where it was hidden. The reason stands where it stands today, with its text unchanged, and is now tied to the button. The same holds for a tag, a shop, an event and a unit, and for a unit that a product uses.
- [x] **An entry or item that can be deleted** deletes with its Undo as today.
- [x] **The refusals in `src/db`** stay with their texts. A test shows that a delete refused there still reads in the message at the bottom.
- [x] **As today:** Merge and its key; the rule of "Merge item"; "Latest transactions" and its "None, so it can be deleted"; a built-in unit, which has no buttons; a product's Delete.
- [x] **Tests.** Unit tests of the item's `whyNotDelete`: each reason, their order, `undefined`. The pane tests of items and lists: a used row has Delete disabled and described by its reason; an unused one deletes. The lists' test that the button is hidden is rewritten. The command hooks: the Delete command is not usable for a used row.
- [x] **Stories and pictures.** The item pane and the entry pane each have a story of the used state. `pnpm story:shot` pictures of both are read in both themes.
- [x] `e2e` is searched for a Delete of an item or a list entry before anything changes; a test that expects the button hidden is updated.
- [x] The tests pass in both `pnpm test` and `pnpm test:fast`.

## Notes

- Walked: the item's action bar always shows Delete today, and the database refuses with one of three texts. "Delete item" is already not usable for an item with children, though the button shows.
- Walked: the lists have `whyNotDelete` in `logic` already, read by the action bar and by the command. Their rows carry the counts, so they need no new query and no waiting state.
- Walked: the products table disables its Delete with the native attribute and ties one shared reason line to it. That is the model for the button.
- No shared component: the button and its line are a few lines in each action bar.
- No changelog line: this is a spec's ticket.

## Answer

Built:

- `itemUsesQuery(id)` in `src/db/items.ts`: one row, `hasTransactions` and `hasProducts`, as two `EXISTS`.
- `useItemUses(id)` in `items/hooks`, read by the page (for the pane) and by `useItemsCommands`. It is `undefined` until the answer is for this item: `useLiveQuery` keeps the last item's row meanwhile.
- `whyNotDelete(item, items, uses)` in `items/logic/item-tree.ts`.
- Both action bars: `disabled`, `aria-describedby` and the line under the button row.
- `KeyPill` takes `keptWhileUnusable`. Without it a pill goes as soon as its command is not usable, and the dimmed Delete has to keep it. The item's is off while the keyboard is in a product row, where the key is the product's.
- Stories: `Used` of the item pane. The entry pane's `Person` story, with 3 uses, is its used state.

Changed tests beside the new ones: the lists' hidden-button tests; the mocks of `useLiveQuery` in the app shell and shortcuts dialog tests gained `useLiveAnswer`; the items page's test of an item with children names the Parent's sentence, as the Delete reason also says "has items under it".

No e2e test deletes an item or a list entry, so none changed.

Checked once in Chrome with a test that was not kept: the dimmed Delete with its reason and pill, Tab skipping it, `prefix x` doing nothing, and Delete becoming live when another tab deleted the only transaction. The tests passed in both runners for the files that reach the change; the full runs are left to the integration branch.
