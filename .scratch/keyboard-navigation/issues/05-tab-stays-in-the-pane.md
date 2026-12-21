# 05: Tab stays in the pane

**What to build:** Tab and Shift+Tab move through the controls of the active **Pane** and wrap at its ends. They never move to another pane, to the navigation or to the messages at the bottom. A list or a grid is one stop: Tab steps over it and the arrows move inside it. Where a control already uses Tab, that still comes first: a cell being edited keeps the edit and goes to the next field, and the quick line takes a suggestion. This is built into the shared pane, so every page that uses the pane gets it.

Spec: `../spec.md` (Panes, the last decision; user stories 59 to 64; Testing Decisions 2).

**Blocked by:** 03 (Panes on Transactions)

**Status:** ready-for-agent

- [ ] Tab on the last control of a pane goes to its first, and Shift+Tab on the first goes to its last
- [ ] Transactions pane 1 walks the wallet filter, the month buttons and the list, with the list as one stop
- [ ] Transactions pane 2 while adding walks the date controls, the wallet and the batch grid, with the grid as one stop
- [ ] Tab while a cell is being edited keeps the edit and goes to the next field, as before, and stays on the last field of the last row
- [ ] Tab in the quick line takes a suggestion, and does nothing when there is none
- [ ] Tab never reaches the navigation, the undo message or the update message
- [ ] Page tests cover the wrap in each pane of Transactions, both ways, and the cases where a control keeps its own Tab
