# 06: The merge part, on items

**What to build:** On the items page, "Merge into" can be cancelled with a Cancel button and with Escape, and it is closed after I choose another item or leave the page. It is built as one shared part that categories and the lists take in ticket 07. See "The merge part" and "Requests" in `../spec.md`.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Acceptance criteria

- [ ] **The part** is in `shared/panes`: a store with the id of the row that Merge was asked for and a counter raised on each ask; the function that asks; and a component that shows the "Merge into" combobox, the "Merge into X" button once a target is picked, and Cancel. The component takes the row's id, the placeholder, the options, what to do with the picked target, and the Merge button that gets the focus back. It has no flags.
- [ ] **Open and closed, as Count is.** The component is open from the first ask for its row after it was mounted, until it is cancelled. An ask made before it was mounted, or for another row, does not open it.
- [ ] **Scenario, cancel.** With "Apple" chosen I press Merge: "Merge into" shows with the focus in it, and Cancel beside it. I pick "Fruit / Pear": "Merge into Fruit / Pear" and Cancel stand beside it. I press Cancel: "Merge into" is gone and the focus is on the Merge button. I press Merge again: it opens with nothing picked.
- [ ] **Scenario, Escape.** With the popup of the combobox open, Escape closes only the popup. Escape again, in the field, on "Merge into X" or on Cancel, closes "Merge into" and puts the focus on the Merge button. Escape elsewhere in the pane does what it does today.
- [ ] **Scenario, another row.** With "Merge into" open on "Apple" I click "Milk": Milk's pane shows no "Merge into". I press the up arrow back onto "Apple": the focus stays on the row and "Merge into" is closed.
- [ ] **Scenario, leaving.** With "Merge into" open I go to Wallets and back to Items: the item is still chosen, as today, and "Merge into" is closed.
- [ ] **Asked again while open,** by the button or the key: the focus returns to the field and the pick is kept, as today.
- [ ] **On a phone** the field is the browser's select, and Cancel closes it.
- [ ] **A merge, as today:** the message `“Apple” merged into “Pear”.` with Undo, the kept item chosen, and "Merge into" closed. A refused or failed merge shows in the message at the bottom and leaves "Merge into" open with its pick.
- [ ] **As today:** the items on offer, their order and "Parent / Child" labels, the placeholder "Choose an item", when the Merge command is usable, and the typed field of a product's Merge and Move. No hint line is added.
- [ ] The items feature holds no merge store and no opener of its own, and nothing clears a store after a merge.
- [ ] The part has a component test for the open and closed rules, Cancel, the two Escapes and the second ask, and a story with nothing picked and with a target picked. The page test of items gains Cancel, and the row scenario above. The tests of the items commands ask through the shared function.
- [ ] `e2e` is searched for "Merge into" before the change.
- [ ] The tests pass in both `pnpm test` and `pnpm test:fast`.

## Notes

- Walked: the pane of an item is mounted anew when another item is chosen, and the action bar stands outside the item's form, after the products table. So the choice of another row and leaving the page close the part with no code of their own.
- Walked: the combobox stops Base UI from taking the value away on Escape while its popup is closed, and does nothing else then. Whether the popup is open has to be told apart by the smallest means the combobox allows; a change to the combobox itself keeps its other users as they are.
- Not run in a browser: that arrowing onto a row with an open "Merge into" moves the keyboard into it today. See it before fixing it.
- **Tabs:** whether "Merge into" is open is in this tab's memory only. An item deleted in another tab still closes its pane, and a picked target deleted there still empties the field.
- No changelog line: this is a spec's ticket.
