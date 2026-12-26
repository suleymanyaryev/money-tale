# 04: Armed hints by pane

**What to build:** Every key after the prefix is a **Page key**, which works from every pane of the page, or a **Pane key**, which works only while its pane is the **Active pane**. While the app is armed, a pane key shows in the strip and on its button only while its pane is active, and the strip lists the two kinds apart as "This pane" and "This page". A key that is not shown does nothing when pressed.

Spec: `.scratch/hints-by-pane-and-shortcuts-dialog/spec.md` (Armed hints; user stories 1 to 20 and 22; scenarios 1 to 3).

- A command says where it belongs: to the page, or to one or more panes. A command that belongs to several panes works while any of them is active.
- On Transactions a pane key belongs to what the pane shows, not to its number: list, search form, selection, details, add grid (with the slip), quick line. A pane key works only while what it belongs to is on screen and is the active pane. The conditions each command has today stay and combine with this.

  | Belongs to | Keys |
  |---|---|
  | Page | `/` search, `\` advanced search, `q` to finish, `n` add transactions, `r` receipt, `v` choose the wallet, `[` `]` months, `a` select all, `u` undo |
  | List | `y` export the matches |
  | List, details, add grid | `x` delete, `k` continue receipt, `o` take out, `p` add in |
  | List, selection | `x` delete the selection, `e` change, `z` clear the selection |
  | Selection | `h` empty the field, `g` deselect those that refused |
  | Search form | `z` clear all |
  | Add grid | `x` delete the entered row |
  | Quick line | `h` examples |

- On Wallets, Categories, Items, Lists and Debts, the keys that act on the chosen entry belong to both the list and the form, and the keys that open or switch something are page keys. These pages behave as today. Settings has one pane, so its keys are page keys.
- The strip shows "This pane" first, then "This page". A heading with no keys is left out. The order inside a group is the order of today. "No actions on this page" shows when both are empty.
- The page letters, the fold key and the pane numbers keep their own hints. Alt and Cmd shortcuts are not touched.

Docs written in this ticket:

- `GLOSSARY.md`, under "Keyboard", gains **Active pane** (the pane that has the keyboard), **Pane key** (a key after the prefix that works only while its pane is the active one) and **Page key** (a key after the prefix that works from every pane of a page).
- The rule in `docs/planning/feature-scope.md`, "While the app is armed it lists the keys that work and shows each one on its button", gains the two kinds of key and the active pane.

The existing e2e test of the prefix keys must still pass.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] On Transactions with the add pane open and the keyboard on a row of the list, press the prefix: "Examples" shows no key and the strip does not list `H`.
- [x] Move to the quick line with `prefix 3`, with nothing typed, nothing just entered and no receipt open, and press the prefix: "Examples" shows `H`, and the strip lists it under "This pane".
- [x] With the keyboard in the add grid, press the prefix: "Examples" shows no key, and `prefix h` does not open the examples.
- [x] Choose a transaction so that the details cover the add pane, and press the prefix from the list and from the details: "Examples" has no key in the strip, and `prefix h` does nothing.
- [x] With the keyboard in the list, the strip lists search, advanced search, to finish, add transactions, receipt, choose the wallet, the months and select all under "This page".
- [x] With the keyboard in the list, press the prefix and then `h`: nothing on the page changes, and the app is no longer armed.
- [x] Select two rows in the list and keep the keyboard there: `prefix x`, `prefix e` and `prefix z` show under "This pane" and work. Open the change form and choose a field that can be emptied: "empty the field" shows its key only once the selection pane is active.
- [x] With the search form open, "clear all" shows its key only while the search form is the active pane.
- [x] With filters applied, "Export the matches" shows its key with the keyboard in the list and not with it in the quick line.
- [x] With a transaction current in the list, `prefix x` deletes it from the list and from the details, and does nothing from the quick line.
- [x] On Wallets with a wallet chosen, the keys for count, archive and delete show and work from the list and from the form, and `prefix n` works from both.
- [x] A pane with no pane keys shows only "This page"; a page with no keys at all shows "No actions on this page".
- [x] The page letters, the fold key and the pane numbers show as before.
- [x] `GLOSSARY.md` has the three terms, and `docs/planning/feature-scope.md` states the rule.

## Answer

A command names the panes it belongs to, or none for a page key. Dispatch, the strip and the key on a button share that rule. The palette and the Alt and Cmd keys do not use it.

A chosen transaction covers the quick line, so "does nothing from the quick line" was tested with the keyboard on a row and then `prefix 3`.

`prefix e` no longer works from inside the advanced search, and `prefix z` from the list does nothing while the search form is open.
