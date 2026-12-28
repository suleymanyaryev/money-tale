# 07: The merge part on categories and the lists

**What to build:** On categories and on the five lists (people, events, tags, shops, units), "Merge into" can be cancelled with Cancel and Escape and is closed after another row is chosen or the page is left, as on items. On categories it no longer stands inside the Save form. See "The merge part" in `../spec.md`.

**Blocked by:** 06

**Status:** ready-for-agent

## Acceptance criteria

- [ ] Categories and the lists use the shared merge part of ticket 06. Neither feature holds a merge store or an opener of its own, and nothing clears a store after a merge.
- [ ] **Scenario, categories.** With "Bread" chosen I press Merge and pick "Food / Pastry": "Merge into Food / Pastry" and Cancel stand beside the field. Escape with the popup closed, or Cancel, closes "Merge into" and puts the focus on the Merge button.
- [ ] **Scenario, lists.** On People with "wife" chosen I press Merge: the field reads "Choose a person". Cancel closes it and the focus is on Merge. The same on events, tags, shops and units, each with its own noun.
- [ ] **Scenario, another row.** With "Merge into" open on "Bread" I click "Milk", then arrow back onto "Bread": the focus stays on the row and "Merge into" is closed. The same on a list.
- [ ] **Scenario, leaving.** With "Merge into" open on a category I go to Wallets and back: the category is still chosen, as today, and "Merge into" is closed. On a list, after leaving the tab and choosing the entry again, it is closed.
- [ ] **Scenario, the other kind.** Changing between Expense and Income clears the choice, as today, and "Merge into" is closed on return.
- [ ] **Scenario, another tab.** A category archived in another tab loses its action bar, as today. After it is brought back, "Merge into" is closed and takes no focus.
- [ ] **Outside the Save form.** The category's action bar (Merge, Archive, Delete and "Merge into") is no longer inside the category form, and stands in the same place and at the same width on screen.
- [ ] **Scenario, refusals stay.** I give "Bread" a name that is taken and press Save: the refusal shows at Name. I open Merge and pick a target: the refusal is still there.
- [ ] **Scenario, Enter.** Enter in the "Merge into" field with its popup closed does not save the category.
- [ ] **As today on categories:** the targets are active categories of the same kind in tree order with "Parent / Child" labels; the placeholder "Choose a category"; when the Merge command is usable; the bar is absent for an archived category.
- [ ] **As today on the lists:** the targets are the other entries by name, without built-in units; a built-in unit has no bar; the reason of a Delete that is not allowed stands between the buttons and "Merge into"; the command reads "Merge person" and so on.
- [ ] **A merge, as today:** the message with Undo, the kept row chosen, "Merge into" closed. A refusal or a failure shows in the message at the bottom and leaves it open with its pick.
- [ ] The page tests of categories and of the five lists each gain Cancel and the row scenario. The tests of the category pane and of the two features' commands ask through the shared function, and the category pane test covers the refusal and the Enter scenarios.
- [ ] `pnpm story:shot` pictures of the category pane, with and without "Merge into" open, are taken before and after in both themes: the bar stands where it stood.
- [ ] `e2e` is searched for "Merge into" before the change: the categories flow expects the focus in the field and then on "Merge into Food & drink / Bread", and the lists flow clicks the field and "Merge into wife".
- [ ] The tests pass in both `pnpm test` and `pnpm test:fast`.

## Notes

- Walked: the pane of a category and the chosen entry of a list are each mounted anew when another row is chosen.
- Walked: the category's action bar is the last child of the category form today, so a change in it reaches the form's handler that clears every refusal.
- Not run in a browser: that Enter in the category's "Merge into" field saves the category today. The combobox stops Enter only while its popup is open. See it before fixing it.
- Ticket 04 changes the rows of these two features, not their action bars.
- **Tabs:** as in ticket 06.
- No changelog line: this is a spec's ticket.
