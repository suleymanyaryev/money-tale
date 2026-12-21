# 03: Panes on Transactions

**What to build:** The Transactions page is split into three numbered **Panes**: 1 the list (with the wallet filter and the month buttons), 2 the add pane without the quick line or the details of the open transaction, 3 the quick line. `prefix 1`, `2` and `3` move to a pane, and `prefix Tab` and `prefix Shift+Tab` step through the panes that can be used now. One pane is always the active one and is marked. While armed, each pane shows its number. A pane takes the keyboard back at the place I left it. The pane is a shared building block that knows no feature, so the other pages can use it in ticket 06.

Spec: `../spec.md` (Panes; user stories 15 to 17, 20 to 25, 29 to 39, 65; Testing Decisions 2). The look is the one chosen in ticket 01.

**Blocked by:** 01 (Prototype the look of the armed state), 02 (The prefix, and every registered key behind it)

**Status:** resolved

- [x] `prefix 1` moves to the list, on the row it was left on, or the chosen or first row
- [x] `prefix 2` moves to the selected cell of the batch grid while adding, to the date field when the batch is empty, and to the current field of the details when a transaction is open
- [x] `prefix 3` moves to the quick line; with a transaction open it closes the details and returns to adding
- [x] `prefix Tab` and `prefix Shift+Tab` go through the usable panes in number order and wrap: 1, 2, 3 while adding, 1 and 2 with a transaction open
- [x] A pane goes back to the element that had focus in it last, and to its starting place when that element is gone
- [x] Leaving a pane by the prefix while a cell is being edited keeps the edit, as Tab does; half-typed text stays in the quick line
- [x] One pane is always active and marked; focus moving into a pane by key or by click makes it active
- [x] With focus on nothing, the next key press gives the keyboard back to the active pane
- [x] When the active pane goes away, pane 1 takes the keyboard
- [x] Opening Transactions by `prefix t` puts the keyboard in pane 1, and in the quick line when no row is remembered; `prefix t` on Transactions itself does the same
- [x] Each pane shows its number while armed, in the look chosen in ticket 01, and not otherwise
- [x] Nothing shows or changes below the desktop breakpoint
- [x] The pane has stories: active, not active, armed with its number, armed and dimmed
- [x] Page tests cover the pane keys from each pane and from a cell being edited, the remembered place, and the pane that goes away

## Comments

Decisions the spec left open, taken in the build:

- "A remembered row" when Transactions opens is the chosen transaction, which outlives the page. With one chosen, the page opens in pane 1 on it; with none, in the quick line. The place a pane remembers is the focused element, so it is kept while the page stays open, not across pages.
- `prefix 2` with rows in the batch and no cell selected lands on the first cell of the first row, the grid's one Tab stop.
- Pane 3 cannot be used while a transaction is open, so `prefix Tab` skips it, but its number still works: the pane is given a way to open itself (`open`), which closes the details. A pane with no such way does nothing on its number, as ticket 06 needs for the dimmed pane 2.
- A cell or a details field being edited is kept whenever the focus moves to another element: by the prefix, and also by a click elsewhere. A window losing focus ends no edit.
- A pane has no name in the build: nothing reads one yet, and an `aria-label` on the pane would clash with the regions and fields inside it. Ticket 07 can add one if the strip needs it.
- The pane keys (`prefix 1` to `3`, `Tab`, `Shift+Tab`) are commands of every page, mounted by the shell, so the palette and Settings list them. On a page with no panes yet they do nothing.
- A prefix key can name Shift (`prefix shift+tab`). Shift is still not looked at otherwise.
- Plain keys that cross panes (Esc, Up, Down and Enter between the grid and the quick line, Esc from the details) are left for ticket 04. They still work and make the pane they land in active.
- The story tests run below the desktop width, where the mark and the badge are hidden, so their accessibility checks do not see them. The look is the one of the prototype.
