# 05: Keyboard shortcuts dialog on prefix ?

**What to build:** One dialog lists every key in headed groups. `prefix ?` opens it on any page, the command palette lists it as "Keyboard shortcuts", and the Settings page has one "Keyboard shortcuts" row with a "Show" button in place of today's long list. The strip in the navigation ends with one line, "? all keys".

Spec: `.scratch/hints-by-pane-and-shortcuts-dialog/spec.md` (Keyboard shortcuts dialog; user stories 21 and 23 to 40; scenarios 4 to 7).

- `?` becomes a key a shortcut can name. `prefix ?` matches the typed character `?` (Shift and the slash key on a US layout, Shift and 7 on a Russian one), and also Shift with the slash key by position. Its label is the prefix followed by `?`.
- A command carries the group it is listed under, as a field of the command. It is not read from the title, and titles stay as they are. Within Transactions the group of a pane key follows from the panes it belongs to (ticket 04), and a key that belongs to several panes is listed in each.
- Groups, in this fixed order:
  1. General: undo, and the four rows that are no command (open commands, the wallet above, the wallet below, save the form)
  2. Navigation: the page letters, the pane numbers, next and previous pane, fold
  3. Transactions: Page, List, Search form, Selection, Details, Add pane, Quick line
  4. Wallets, Debts, Categories, Items, Lists, Settings
- Backup, rates and update keys are under Settings, the page they work on. The Alt keys of the add pane are under Add pane.
- A key that cannot be used now is listed and looks like the others.
- On opening, the group of the open page moves to the top, and on Transactions the group of the pane that was active when the dialog opened comes first within it. The rest keeps the fixed order. The list is never cut down. The same rule holds when it is opened from the Settings row.
- The sentence that says what the prefix is moves from the Settings page to the top of the dialog.
- While the dialog is open the other shortcuts are held, as in the restore dialog. Esc closes it. It scrolls inside. There is no search box.
- It is built on the same dialog parts and classes as the restore dialog; no shared dialog component is extracted.
- The Settings row is the name "Keyboard shortcuts" and a "Show" button that carries the `?` key while armed. It shows on a phone too.
- The strip ends with "? all keys" on every page, outside "This pane" and "This page".

The dialog gets a story. The cases of the Settings page test about the list of shortcuts move to the dialog. If `docs/planning/feature-scope.md` says where the shortcuts are listed, it points to the dialog and `prefix ?`.

**Blocked by:** 04 (Armed hints by pane)

**Status:** resolved

- [x] The Settings page shows a "Keyboard shortcuts" row with a "Show" button, and no list of keys and no sentence about the prefix. Activating the button opens the dialog.
- [x] Press the prefix on the Settings page: the "Show" button shows `?`.
- [x] `prefix ?` opens the dialog on Transactions, on Wallets and on Settings, also with the keyboard in a text field.
- [x] With a Russian layout, the prefix and then Shift and 7 opens the dialog, and so does the prefix and then Shift and the slash key. The prefix and the slash key alone still goes to the search.
- [x] The dialog shows the groups under their headings, and says at its top what the prefix is.
- [x] With no transaction chosen, "Transaction: delete" is listed with its key under Transactions, List, and looks like the other rows.
- [x] "Transaction: delete" is listed under List, Details and Add pane.
- [x] "Open commands", the two arrows of the wallet list and "Save the form" are under General.
- [x] Each command with a key is listed, and no key is listed twice within one group.
- [x] On Transactions with the keyboard in the add grid, `prefix ?` shows Transactions first and Add pane first within it. From the quick line, Quick line is first. Every other group is still listed.
- [x] On Wallets, `prefix ?` shows Wallets first. Opened from the Settings row, Settings is first.
- [x] While the dialog is open, a prefix key such as `prefix n` does nothing on the page behind. Esc closes the dialog and returns the keyboard to where it was.
- [x] The command palette lists "Keyboard shortcuts", and choosing it opens the dialog.
- [x] While armed, the strip ends with "? all keys" on every page, below both groups.
- [x] The dialog has a story that passes the accessibility checks in both themes.

## Answer

The dialog opens with `prefix ?`, from the palette and from the Settings row. The strip ends with "? all keys". A typed `?` is read before key positions, so it works on French AZERTY and Dvorak too.

"No key is listed twice within one group" holds for commands: two commands that share a key, such as the two on `prefix x` under Add pane, are both listed. "Keyboard shortcuts" itself is under General, and the dialog has a Close button for phones.
