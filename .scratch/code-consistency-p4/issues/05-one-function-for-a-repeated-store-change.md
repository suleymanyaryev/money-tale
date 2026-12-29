# 05: One function for a repeated store change

**What to build:** A change to a store that is written out in more than one place becomes one named function in the feature's `utils`, and the places call it. Nothing changes on screen. See "Stores" in `../spec.md`.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Acceptance criteria

- [ ] **The month reset** of the transactions list is one function, called from every place that writes it today.
- [ ] **Each other repeated change** is one function: closing the phone pane, the focus of the details off and on, the reset of the details, closing the search form, ending the grid's edit, and the search line's start. A function that already does the change is used, not doubled.
- [ ] **Searched again** before the work and at the end: every `setState` in `src/features`, outside tests and stories, grouped by the change it makes. A change that stands in more than one place is moved here or named in the answer as staying, with the reason (for example two changes that look alike and mean different things).
- [ ] A change written once stays where it is. No change is moved only to be in `utils`.
- [ ] Each function is named after what it means to the user ("show the current month"), not after the field it sets.
- [ ] **`docs/architecture.md`:** the sentence that the functions that change a store live in `utils` says instead that a change written in more than one place is one named function in `utils`.
- [ ] No lint rule is added.
- [ ] The present tests of the touched utils, components and pages pass with no change to what they expect, in both `pnpm test` and `pnpm test:fast`.

## Notes

- Searched, changes written more than once today: the month reset of the list (7 places: twice in the edit of a slip, twice in the add pane's settings, entering a line, moving a line, and inside a larger change when the add pane opens and in the search page setup); closing the phone pane (5); the details' focus off (3) and on (2); the details' reset (2); closing the search form (2); ending the grid's edit (2); the search line's start (2); closing the open debts form (2).
- Where the month reset is one field of a larger change, the larger change stays one `setState`; whether it can call the function is the implementer's reading.
- `chooseEntry` of the lists is the model.
- Ticket 03 edits the command file of `transactions`, which has a `setState` for the month step. Leave that one unless it is one of the repeated changes.
- No changelog line: this is a spec's ticket.
