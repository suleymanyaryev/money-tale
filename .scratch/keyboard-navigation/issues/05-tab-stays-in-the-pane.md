# 05: Tab stays in the pane

**What to build:** Tab and Shift+Tab move through the controls of the active **Pane** and wrap at its ends. They never move to another pane, to the navigation or to the messages at the bottom. A list or a grid is one stop: Tab steps over it and the arrows move inside it. Where a control already uses Tab, that still comes first: a cell being edited keeps the edit and goes to the next field, and the quick line takes a suggestion. This is built into the shared pane, so every page that uses the pane gets it.

Spec: `../spec.md` (Panes, the last decision; user stories 59 to 64; Testing Decisions 2).

**Blocked by:** 03 (Panes on Transactions)

**Status:** resolved

- [x] Tab on the last control of a pane goes to its first, and Shift+Tab on the first goes to its last
- [x] Transactions pane 1 walks the wallet filter, the month buttons and the list, with the list as one stop
- [x] Transactions pane 2 while adding walks the date controls, the wallet and the batch grid, with the grid as one stop
- [x] Tab while a cell is being edited keeps the edit and goes to the next field, as before, and stays on the last field of the last row
- [x] Tab in the quick line takes a suggestion, and does nothing when there is none
- [x] Tab never reaches the navigation, the undo message or the update message
- [x] Page tests cover the wrap in each pane of Transactions, both ways, and the cases where a control keeps its own Tab

## Comments

Decisions the spec left open, taken in the build:

- The pane finds its stops itself: every visible, enabled element in it with a tab index of 0 or more, in page order. A list or grid is one stop because only its current row or cell has a tab index.
- A control that uses Tab itself either stops the key (the cell and field editors) or prevents it (the quick line with a suggestion); the pane leaves such a key alone. Tab with Ctrl, Alt or Cmd is left alone too.
- The quick line with no suggestion does nothing on Tab because it is the only stop in pane 3, not by a rule of its own. A control added to pane 3 later would become a stop.
- Pane 1 also walks Add; pane 2 while adding also walks the grid's Clear button, before the cells. Pane 2 with a transaction open walks Back to the list (shown only on a phone) and the current field.
- Tab on the last field of the last row now keeps the edit and stays (`grid-keys.ts`, `nextField`). Ticket 04 owns the grid's other edge keys (Enter, Down after the last row, Esc), which still go to the quick line here.
- The navigation is never reached because it is in no pane; no page test renders the shell, so this is covered only by the wrap itself and the undo message test.
