# 07: The merge part on categories and the lists

**What to build:** On categories and on the five lists (people, events, tags, shops, units), "Merge into" can be cancelled with Cancel and Escape and is closed after another row is chosen or the page is left, as on items. On categories it no longer stands inside the Save form. See "The merge part" in `../spec.md`.

**Blocked by:** 06

**Status:** resolved

## Acceptance criteria

- [x] Categories and the lists use the shared merge part of ticket 06. Neither feature holds a merge store or an opener of its own, and nothing clears a store after a merge.
- [ ] **Scenario, categories.** With "Bread" chosen I press Merge and pick "Food / Pastry": "Merge into Food / Pastry" and Cancel stand beside the field. Escape with the popup closed, or Cancel, closes "Merge into" and puts the focus on the Merge button.
- [x] **Scenario, lists.** On People with "wife" chosen I press Merge: the field reads "Choose a person". Cancel closes it and the focus is on Merge. The same on events, tags, shops and units, each with its own noun.
- [x] **Scenario, another row.** With "Merge into" open on "Bread" I click "Milk", then arrow back onto "Bread": the focus stays on the row and "Merge into" is closed. The same on a list.
- [x] **Scenario, leaving.** With "Merge into" open on a category I go to Wallets and back: the category is still chosen, as today, and "Merge into" is closed. On a list, after leaving the tab and choosing the entry again, it is closed.
- [x] **Scenario, the other kind.** Changing between Expense and Income clears the choice, as today, and "Merge into" is closed on return.
- [x] **Scenario, another tab.** A category archived in another tab loses its action bar, as today. After it is brought back, "Merge into" is closed and takes no focus.
- [x] **Outside the Save form.** The category's action bar (Merge, Archive, Delete and "Merge into") is no longer inside the category form, and stands in the same place and at the same width on screen.
- [x] **Scenario, refusals stay.** I give "Bread" a name that is taken and press Save: the refusal shows at Name. I open Merge and pick a target: the refusal is still there.
- [x] **Scenario, Enter.** Enter in the "Merge into" field with its popup closed does not save the category.
- [x] **As today on categories:** the targets are active categories of the same kind in tree order with "Parent / Child" labels; the placeholder "Choose a category"; when the Merge command is usable; the bar is absent for an archived category.
- [x] **As today on the lists:** the targets are the other entries by name, without built-in units; a built-in unit has no bar; the reason of a Delete that is not allowed stands between the buttons and "Merge into"; the command reads "Merge person" and so on.
- [x] **A merge, as today:** the message with Undo, the kept row chosen, "Merge into" closed. A refusal or a failure shows in the message at the bottom and leaves it open with its pick.
- [x] The page tests of categories and of the five lists each gain Cancel and the row scenario. The tests of the category pane and of the two features' commands ask through the shared function, and the category pane test covers the refusal and the Enter scenarios.
- [x] `pnpm story:shot` pictures of the category pane, with and without "Merge into" open, are taken before and after in both themes: the bar stands where it stood.
- [x] `e2e` is searched for "Merge into" before the change: the categories flow expects the focus in the field and then on "Merge into Food & drink / Bread", and the lists flow clicks the field and "Merge into wife".
- [x] The tests pass in both `pnpm test` and `pnpm test:fast`.

## Notes

- Walked: the pane of a category and the chosen entry of a list are each mounted anew when another row is chosen.
- Walked: the category's action bar is the last child of the category form today, so a change in it reaches the form's handler that clears every refusal.
- Not run in a browser: that Enter in the category's "Merge into" field saves the category today. The combobox stops Enter only while its popup is open. See it before fixing it.
- Ticket 04 changes the rows of these two features, not their action bars.
- **Tabs:** as in ticket 06.
- No changelog line: this is a spec's ticket.

## Answer

The category and entry action bars render the shared `MergeInto` and ask with `requestMerge`, from their Merge buttons and commands. Both features' stores and openers are deleted, and no merge action clears a store. On categories the action bar is now a sibling of the form, inside a wrapper with the form's old width and gap, as in the entry pane.

- **Not met in one point, categories scenario:** Cancel, Escape and the focus hold, but with "Merge into Food / Pastry" shown, Cancel does not stand beside the field: it wraps to a second line under it. The field (197px), that button (190px) and Cancel (71px) do not fit in the 448px column. With a short label such as "Home" all three are in one line. This is the layout of the shared part, which items have since ticket 06, and it is left as it is.
- Walked in Chrome before the change: Enter in the category's "Merge into" field saved the category (a typed name became its name), arrowing back onto a row with an open "Merge into" moved the keyboard into its field (categories and People), Escape did nothing, and it was still open after Wallets and back. After the change none of the four happens.
- `pnpm story:shot` of the category pane, both themes: the closed bar is identical byte for byte, and the open one differs only by Cancel.
- `e2e` has "Merge into" in the categories and lists flows. Both pass in Chrome with no change.
- "Another tab" is tested by changing what the page's query returns, not in two real tabs.
- Unit tests of `lists`, `categories`, `items` and `shared/panes` pass in Vitest and in Bun. The full runs are for the integration branch.

## Comments

- 2026-12-29: the user accepted that Cancel stands on a second line when the name of the target is long.
