# 03: Panes on Transactions

**What to build:** The Transactions page is split into three numbered **Panes**: 1 the list (with the wallet filter and the month buttons), 2 the add pane without the quick line or the details of the open transaction, 3 the quick line. `prefix 1`, `2` and `3` move to a pane, and `prefix Tab` and `prefix Shift+Tab` step through the panes that can be used now. One pane is always the active one and is marked. While armed, each pane shows its number. A pane takes the keyboard back at the place I left it. The pane is a shared building block that knows no feature, so the other pages can use it in ticket 06.

Spec: `../spec.md` (Panes; user stories 15 to 17, 20 to 25, 29 to 39, 65; Testing Decisions 2). The look is the one chosen in ticket 01.

**Blocked by:** 01 (Prototype the look of the armed state), 02 (The prefix, and every registered key behind it)

**Status:** ready-for-agent

- [ ] `prefix 1` moves to the list, on the row it was left on, or the chosen or first row
- [ ] `prefix 2` moves to the selected cell of the batch grid while adding, to the date field when the batch is empty, and to the current field of the details when a transaction is open
- [ ] `prefix 3` moves to the quick line; with a transaction open it closes the details and returns to adding
- [ ] `prefix Tab` and `prefix Shift+Tab` go through the usable panes in number order and wrap: 1, 2, 3 while adding, 1 and 2 with a transaction open
- [ ] A pane goes back to the element that had focus in it last, and to its starting place when that element is gone
- [ ] Leaving a pane by the prefix while a cell is being edited keeps the edit, as Tab does; half-typed text stays in the quick line
- [ ] One pane is always active and marked; focus moving into a pane by key or by click makes it active
- [ ] With focus on nothing, the next key press gives the keyboard back to the active pane
- [ ] When the active pane goes away, pane 1 takes the keyboard
- [ ] Opening Transactions by `prefix t` puts the keyboard in pane 1, and in the quick line when no row is remembered; `prefix t` on Transactions itself does the same
- [ ] Each pane shows its number while armed, in the look chosen in ticket 01, and not otherwise
- [ ] Nothing shows or changes below the desktop breakpoint
- [ ] The pane has stories: active, not active, armed with its number, armed and dimmed
- [ ] Page tests cover the pane keys from each pane and from a cell being edited, the remembered place, and the pane that goes away
