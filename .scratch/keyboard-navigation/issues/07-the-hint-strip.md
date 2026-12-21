# 07: The hint strip

**What to build:** While the app is armed, a strip in the navigation, under the page links, lists the action keys that work on this **Page** now, each with what it does: on Transactions new, delete and undo; on Wallets and Categories new; on Lists the four lists; and undo wherever there is something to undo. With the page letters in the navigation and the numbers on the panes, everything the **Prefix** can do is on screen. Settings says in one line what the prefix is.

Spec: `../spec.md` (Hints and texts; user stories 67, 68, 71). The look is the one chosen in ticket 01.

**Blocked by:** 01 (Prototype the look of the armed state), 02 (The prefix, and every registered key behind it)

**Status:** resolved

- [x] The strip shows only while armed, at desktop width, in the look chosen in ticket 01
- [x] It lists the prefix keys of the commands that work on the open page now, and not the page letters or the pane numbers, which have their own hints
- [x] A key that would do nothing now is not listed (undo with nothing to undo, a key of another page)
- [x] The strip sits in the empty part of the navigation under the page links; it does not move the page links or the foot of the navigation, or cover the undo and update messages
- [x] The "Keyboard shortcuts" group in Settings says in one line what the prefix is
- [x] The strip has stories for a page with several actions and a page with none
- [x] A test covers the strip on two pages and that it is gone after the second key

## Comments

- On a page with no actions (Items with nothing to undo) the strip still shows, saying "No actions on this page", so the armed state reads the same everywhere.
- The strip lists every registered prefix command that works on the open page, minus the page letters (the shortcuts of the sections) and keys of the form `prefix <digit>`, `prefix tab` and `prefix shift+tab`, kept out in case ticket 03 registers the pane keys as commands. `prefix d` and `prefix u` from ticket 04 appear once registered; undo only when it is registered, which is only when there is something to undo.
- The test covers Transactions and Items in the app shell test with made-up commands; the second key is `n`, which runs and hides the strip.
