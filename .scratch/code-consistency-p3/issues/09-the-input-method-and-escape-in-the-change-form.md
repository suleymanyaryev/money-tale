# 09: The input method, and Escape in the change form

**What to build:** With an input method, the Enter that confirms composed text no longer takes a suggestion, saves the line or commits the cell. In the change form of a selection, one Escape moves the keyboard to the list when no suggestions show. Every other key of the seven fields with suggestions is as today. See "Fields with suggestions" in `../spec.md`.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Acceptance criteria

- [ ] **Scenario, quick line.** I type `/` and compose a name with an input method; the popup shows a match highlighted. The Enter that confirms the composed text takes no suggestion and saves nothing. The next Enter acts as today.
- [ ] **Scenario, cell.** In a cell of the grid, the details, the transfer details or a receipt's slip, the confirming Enter does not complete the text, commit or move. The next Enter acts as today.
- [ ] **Scenario, product field.** In the Move or Merge field of a product on the items page, the confirming Enter does not move or merge and shows no refusal.
- [ ] **Scenario, "Create product".** In its item field, the confirming Enter creates nothing and shows no refusal, and Tab during composition creates nothing.
- [ ] **While composing,** the arrows do not move the highlight and Escape does not close, clear or cancel, in those four fields.
- [ ] **Already so, and unchanged:** the chip fields of the advanced search, the value field of the change form, the search line and the command palette.
- [ ] **Scenario, change form.** With three transactions selected I type "zzz" in the Category value field: no popup, and "no category" under the field. One Escape moves the keyboard to the list, and "zzz" is still in the field.
- [ ] **Scenario, change form with suggestions.** I type "fo" and suggestions show: the first Escape closes only the popup, the second moves the keyboard to the list, as today.
- [ ] **Scenario, advanced search.** In a chip field I type a text that matches nothing: Escape clears the text and the advanced search stays open, as today. Escape in the empty field closes the advanced search, as today.
- [ ] **No other key changes** in any of the seven fields: Enter, Tab, Shift+Tab, Escape, the arrows, a click and leaving the field act as today, and the hint lines read as today.
- [ ] No field with suggestions is moved onto another hook: the shared suggestion hook, the name-field hook and the three handlers written by hand stay.
- [ ] **Tests.** A component test sends a key down that is composing, and then the same key that is not, to the quick line, the cell editor, the product field and "Create product". A test of the selection pane covers the two change form scenarios, and a test of the advanced search covers its scenario. The cell editor has a test file; the others get one.
- [ ] The tests pass in both `pnpm test` and `pnpm test:fast`.

## Notes

- Searched: the keys of the suggestions are read in five places: the shared suggestion hook (the product field and "Create product"), the name-field hook (the advanced search and the change form), the quick line, the search line and the cell editor. Composing is checked in the name-field hook and the search line only.
- Walked: "Create product" handles Tab with no suggestions itself, before it hands the key to the shared hook, so the check is needed there too.
- Walked: the name-field hook takes Escape while it counts as open and text is typed, also when no suggestion shows. In the change form that Escape closes nothing, and the selection pane then leaves it alone because it was used. In the advanced search the same Escape clears the typed text, which must stay.
- No changelog line: this is a spec's ticket.
