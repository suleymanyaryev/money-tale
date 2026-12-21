# 07: The hint strip

**What to build:** While the app is armed, a strip in the navigation, under the page links, lists the action keys that work on this **Page** now, each with what it does: on Transactions new, delete and undo; on Wallets and Categories new; on Lists the four lists; and undo wherever there is something to undo. With the page letters in the navigation and the numbers on the panes, everything the **Prefix** can do is on screen. Settings says in one line what the prefix is.

Spec: `../spec.md` (Hints and texts; user stories 67, 68, 71). The look is the one chosen in ticket 01.

**Blocked by:** 01 (Prototype the look of the armed state), 02 (The prefix, and every registered key behind it)

**Status:** ready-for-agent

- [ ] The strip shows only while armed, at desktop width, in the look chosen in ticket 01
- [ ] It lists the prefix keys of the commands that work on the open page now, and not the page letters or the pane numbers, which have their own hints
- [ ] A key that would do nothing now is not listed (undo with nothing to undo, a key of another page)
- [ ] The strip sits in the empty part of the navigation under the page links; it does not move the page links or the foot of the navigation, or cover the undo and update messages
- [ ] The "Keyboard shortcuts" group in Settings says in one line what the prefix is
- [ ] The strip has stories for a page with several actions and a page with none
- [ ] A test covers the strip on two pages and that it is gone after the second key
