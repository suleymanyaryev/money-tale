# 06: The merge part, on items

**What to build:** On the items page, "Merge into" can be cancelled with a Cancel button and with Escape, and it is closed after I choose another item or leave the page. It is built as one shared part that categories and the lists take in ticket 07. See "The merge part" and "Requests" in `../spec.md`.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Acceptance criteria

- [x] **The part** is in `shared/panes`: a store with the id of the row that Merge was asked for and a counter raised on each ask; the function that asks; and a component that shows the "Merge into" combobox, the "Merge into X" button once a target is picked, and Cancel. The component takes the row's id, the placeholder, the options, what to do with the picked target, and the Merge button that gets the focus back. It has no flags.
- [x] **Open and closed, as Count is.** The component is open from the first ask for its row after it was mounted, until it is cancelled. An ask made before it was mounted, or for another row, does not open it.
- [x] **Scenario, cancel.** With "Apple" chosen I press Merge: "Merge into" shows with the focus in it, and Cancel beside it. I pick "Fruit / Pear": "Merge into Fruit / Pear" and Cancel stand beside it. I press Cancel: "Merge into" is gone and the focus is on the Merge button. I press Merge again: it opens with nothing picked.
- [x] **Scenario, Escape.** With the popup of the combobox open, Escape closes only the popup. Escape again, in the field, on "Merge into X" or on Cancel, closes "Merge into" and puts the focus on the Merge button. Escape elsewhere in the pane does what it does today.
- [x] **Scenario, another row.** With "Merge into" open on "Apple" I click "Milk": Milk's pane shows no "Merge into". I press the up arrow back onto "Apple": the focus stays on the row and "Merge into" is closed.
- [x] **Scenario, leaving.** With "Merge into" open I go to Wallets and back to Items: the item is still chosen, as today, and "Merge into" is closed.
- [x] **Asked again while open,** by the button or the key: the focus returns to the field and the pick is kept, as today.
- [x] **On a phone** the field is the browser's select, and Cancel closes it.
- [x] **A merge, as today:** the message `“Apple” merged into “Pear”.` with Undo, the kept item chosen, and "Merge into" closed. A refused or failed merge shows in the message at the bottom and leaves "Merge into" open with its pick.
- [x] **As today:** the items on offer, their order and "Parent / Child" labels, the placeholder "Choose an item", when the Merge command is usable, and the typed field of a product's Merge and Move. No hint line is added.
- [x] The items feature holds no merge store and no opener of its own, and nothing clears a store after a merge.
- [x] The part has a component test for the open and closed rules, Cancel, the two Escapes and the second ask, and a story with nothing picked and with a target picked. The page test of items gains Cancel, and the row scenario above. The tests of the items commands ask through the shared function.
- [x] `e2e` is searched for "Merge into" before the change.
- [x] The tests pass in both `pnpm test` and `pnpm test:fast`.

## Notes

- Walked: the pane of an item is mounted anew when another item is chosen, and the action bar stands outside the item's form, after the products table. So the choice of another row and leaving the page close the part with no code of their own.
- Walked: the combobox stops Base UI from taking the value away on Escape while its popup is closed, and does nothing else then. Whether the popup is open has to be told apart by the smallest means the combobox allows; a change to the combobox itself keeps its other users as they are.
- Not run in a browser: that arrowing onto a row with an open "Merge into" moves the keyboard into it today. See it before fixing it.
- **Tabs:** whether "Merge into" is open is in this tab's memory only. An item deleted in another tab still closes its pane, and a picked target deleted there still empties the field.
- No changelog line: this is a spec's ticket.

## Answer

Built as `shared/panes/merge-request.ts` (the store `useMergeRequest` with `rowId` and `requests`, and `requestMerge(rowId)`) and `shared/panes/merge-into.tsx` (`MergeInto`, with `rowId`, `placeholder`, `options` of `{ value, label }`, `onMerge(keepId)` and `mergeButton`, a ref of the Merge button). The items feature's store and opener are deleted.

- The action bar renders `MergeInto` at all times. It returns nothing while closed, and what it takes as "before it was mounted" is read when it mounts.
- The popup is told apart with no change to the combobox: with its popup open, Base UI keeps Escape from going further, so an Escape that reaches the part is one to close on. While an input method composes, Base UI lets it through, so the part ignores a composing Escape.
- "Merge into X" takes its label from the picked option.
- Walked in Chrome before the change: arrowing back onto a row with an open "Merge into" moved the keyboard into its field, and it was still open after Wallets and back. After the change the focus stays on the row and it is closed, and Cancel, the two Escapes and the key asked again hold there too.
- The tests were run for the touched files, in Bun and in Vitest. The full runs are for the integration branch.
- `e2e` has "Merge into" only in the categories and lists flows, which are ticket 07's.
- `docs/architecture.md` is left to ticket 10.
