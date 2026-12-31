# 01: New item, with its Parent

**What to build:** On the Items page you can add an item, and make it a child by picking its Parent. "+ New" above the list and `prefix n` open an empty form in pane 2, and nothing is written until "Add item". It works like "New wallet". See "New item", "Child item" and "Name rules" in `../spec.md` (stories 1-25 and 50).

**Blocked by:** None (can start immediately)

**Status:** resolved

## Acceptance criteria

- [x] **The button.** "+ New" sits right of the "Items" heading above the list, where Wallets and Categories have theirs. Clicking it opens the new item form.
- [x] **The key.** `prefix n` on the Items page does the same from the list and from the pane. While the app is armed the `n` shows on "+ New".
- [x] **The form.** Pane 2 shows the heading "New item", Name (empty, with the cursor), Parent, and the button "Add item". It shows no products, no Merge and no Delete, and has no Cancel and no Escape.
- [x] **Nothing is written** until "Add item" or Enter. Choosing another item drops the form and what was typed.
- [x] **Adding.** With no items at all: `prefix n`, type `Beverage`, Enter. Beverage is in the list and chosen, the pane shows its own form with its (empty) products, and the keyboard is still in Name.
- [x] **One write.** The item is inserted with its parent in one write, by saving an item that has no id, as wallets and categories do. The name check and the check that the parent is a top-level item run in that write. `addItem` and `insertItem`, used while entering, stay as they are.
- [x] **Parent choices.** The Parent of a new item offers "None (top level)" and every top-level item, and no child item.
- [x] **Parent pre-fill** is a pure function in the feature's `logic`, of the items, the chosen id and the parent of a new form that is already open:
  - a child item is chosen (Cola under Beverage): Beverage
  - an item with children is chosen (Beverage): Beverage
  - a top-level item with no children is chosen (Potato): none
  - nothing is chosen: none
  - the new form is already open: what that form started with
- [x] **A child.** With Beverage chosen and no children yet: `prefix n`, Parent is empty. Type `Cola`, pick Beverage in Parent, Enter. Cola shows indented under Beverage and is chosen. `prefix n` again now has Parent = Beverage, which can be cleared or changed before adding.
- [x] **`prefix n` while the new form is open** keeps what was typed.
- [x] **A taken name.** `cola` while an item Cola exists shows "Another item already has this name." under Name. The name of a product shows "A product already has this name." Nothing is added and the typed text stays.
- [x] **Other name errors.** An empty name and one with `_` show their reason under Name, with the same texts as when renaming.
- [x] **The form's rules** from the `add-a-form` skill: a failure with no reason shows the form's sentence, any edit clears the errors, and a second Enter while the add runs does nothing.
- [x] **The chosen item** store takes `'new'` beside an id and holds the parent the form starts with. Both are set by one named function. The form stays mounted when the new item gets its id.
- [x] **A save that is overtaken.** When another item is chosen while the add still runs, the add finishes and the new item is not chosen over it, as in wallets.
- [x] **Memory only.** The draft is kept nowhere in the browser's storage. A refresh, a duplicated tab or leaving the page starts without it.
- [x] **From another page.** "New item" is in the palette on every page. Run elsewhere, it opens Items with the empty form and the keyboard in Name, by the page's entry pane as Wallets does it.
- [x] **The command** is always usable and its `run` never returns early. While the new form is open, "Merge item" and "Delete item" are not usable.
- [x] **Phone width.** "+ New" stays above the list. The form is its own screen, and Back goes to the list and drops the draft.
- [x] **The empty list** reads "No items yet. Add one with New, or type a line in Transactions." in place of today's two lines.
- [x] **Like before:** Name, Parent and Save of an existing item; its Parent disabled with the reason while it has children; Merge, Delete and their keys; choosing with a click, Up, Down and Enter.
- [x] **Tests.**
  - Unit: the Parent pre-fill, each case above.
  - Real SQLite: an item inserted with a parent; the name taken by an item and by a product, in another letter case too; a parent that is itself a child; a parent that doesn't exist.
  - The Items page: the button, the key from both panes, the armed pill, each criterion above. The swap of the new form for the item's form is tested with a live query that answers late.
  - The commands: "New item" from another page.
- [x] **Stories and pictures.** The item pane has a story of the new form, also at phone width. Its `pnpm story:shot` pictures are read in both themes.
- [x] The tests pass in both `pnpm test` and `pnpm test:fast` for the files this ticket touches.

## Notes

- Walked: the list header is only the heading today, and `prefix n` is free on `/items`.
- Walked: the store of the chosen item holds `string | undefined` and has no `'new'`. The item pane takes a required item, so it has no new mode.
- Walked: `saveItem` only updates and reads the row by its id first. `insertItem` always writes no parent.
- Walked: the name check is across items and products and ignores letter case; `checkedName` blocks an empty name and `_`.
- Walked: Parent is a `Combobox` whose choices are the top-level items except the item itself, and it is disabled when the item has children.
- Walked: the two old empty lines are in the page and its test only, not in `e2e`.
- Categories pre-fills Parent with any chosen top-level row. Don't copy that rule: here it would nest Tomato under Potato.
- Use the skills `add-a-list-page` and `add-a-form`. The reference is the wallets feature.
- No changelog line: this is a spec's ticket.

## Answer

"+ New", `prefix n` and "New item" in the palette open an empty form in pane 2. "Add item" writes the item with its parent in one write and chooses it, in the same form.

- **The write:** `saveItem` in `src/db/items.ts` inserts when it gets no id, and returns the id.
- **The store** (`stores/chosen-item.ts`) also holds `newForm`, the `key` that keeps the form mounted when the item gets its id, and `added`, the ids of the new item and its parent until the live query has it. Until then the pane still shows the form of a new item, with what was saved, and Enter saves to the same item. `shownItem` in `logic/item-tree.ts` tells the page and the commands what is shown. `utils/start-new-item.ts` opens the form, `utils/add-new-item.ts` adds and chooses, and `utils/choose-item.ts` clears it all.
- **Not as in wallets:** the wallets page chooses the new wallet even when another one was chosen while the add ran. Here the ticket's rule holds: the new item is chosen only while its own form is still open. Wallets was left as it is.
- **Extra:** pane 2 with nothing chosen reads "Choose an item, or press `prefix n` to add one.", as Wallets does. The spec doesn't name it.
- **Letters typed while an add runs** are dropped when it ends, as in every form that saves with `saveForm`.
- **Changed test:** "one Tab stop" of the list now passes "+ New" on its way round the pane.
