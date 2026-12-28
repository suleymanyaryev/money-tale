# 03: The category, item and entry forms

**What to build:** The three other forms that are the pane behave as the wallet form of ticket 02: the helper, Save dimmed while saving, every refusal cleared on a change, and the form's message through `FieldError`. See "Form conventions" in `../spec.md`.

**Blocked by:** 02

**Status:** ready-for-agent

## Acceptance criteria

- [ ] **Taken name.** Saving a category, an item, a person, a tag, a shop or an event with a taken name shows the sentence from `src/db` under Name, as today, with the typed text kept.
- [ ] **Another refusal** from `src/db` shows above Save, small and red, said at once. For example, a category put under an archived parent: "“Food” is archived. Bring it back to put a category in it."
- [ ] **No reason.** Each form keeps its sentence: "The category could not be saved. Try again.", "The item could not be saved. Try again.", and for an entry "The person could not be saved. Try again." with the noun of its list.
- [ ] **Clearing.** On each form, with a refusal under Name and one above Save, a change in any field clears both: typing in Name, choosing Parent, choosing Kind, a colour or an icon on the category form, and a date on an event. Today the category and item forms clear only Name's, and none clears the one above Save.
- [ ] **Save while saving.** While the save's promise is open, Save (and "Add category") is disabled, with its label unchanged. The focus stays on Save after a save from the keyboard, by the means ticket 02 found.
- [ ] **Unchanged:** none of the three gains Cancel or Escape, and the reset after a save stays in each form.
- [ ] The three forms hold no `instanceof IntegrityError` and no `instanceof NameTakenError`.
- [ ] Each form has component tests, in the manner of the wallet pane's, for a taken name, a refusal, a failure, the clearing and the disabled Save. The tests pass in both `pnpm test` and `pnpm test:fast`.
