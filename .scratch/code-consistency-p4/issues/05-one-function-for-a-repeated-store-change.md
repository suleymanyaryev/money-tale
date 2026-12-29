# 05: One function for a repeated store change

**What to build:** A change to a store that is written out in more than one place becomes one named function in the feature's `utils`, and the places call it. Nothing changes on screen. See "Stores" in `../spec.md`.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Acceptance criteria

- [x] **The month reset** of the transactions list is one function, called from every place that writes it today.
- [x] **Each other repeated change** is one function: closing the phone pane, the focus of the details off and on, the reset of the details, closing the search form, ending the grid's edit, and the search line's start. A function that already does the change is used, not doubled.
- [x] **Searched again** before the work and at the end: every `setState` in `src/features`, outside tests and stories, grouped by the change it makes. A change that stands in more than one place is moved here or named in the answer as staying, with the reason (for example two changes that look alike and mean different things).
- [x] A change written once stays where it is. No change is moved only to be in `utils`.
- [x] Each function is named after what it means to the user ("show the current month"), not after the field it sets.
- [x] **`docs/architecture.md`:** the sentence that the functions that change a store live in `utils` says instead that a change written in more than one place is one named function in `utils`.
- [x] No lint rule is added.
- [x] The present tests of the touched utils, components and pages pass with no change to what they expect, in both `pnpm test` and `pnpm test:fast`.

## Notes

- Searched, changes written more than once today: the month reset of the list (7 places: twice in the edit of a slip, twice in the add pane's settings, entering a line, moving a line, and inside a larger change when the add pane opens and in the search page setup); closing the phone pane (5); the details' focus off (3) and on (2); the details' reset (2); closing the search form (2); ending the grid's edit (2); the search line's start (2); closing the open debts form (2).
- Where the month reset is one field of a larger change, the larger change stays one `setState`; whether it can call the function is the implementer's reading.
- `chooseEntry` of the lists is the model.
- Ticket 03 edits the command file of `transactions`, which has a `setState` for the month step. Leave that one unless it is one of the repeated changes.
- No changelog line: this is a spec's ticket.

## Answer

Each change that was written in more than one place is one function in its feature's `utils`. The paths below are under `src/features`.

- **The month reset:** `showCurrentMonth` (`transactions/utils/list-view.ts`), 6 places. When the add pane opens it stays a field of the larger change, since a call would split that change in two.
- **The ones listed in the notes:** `closePhonePane`, `closeSearchForm` (3, the search form alone), `uncoverList` (2, the search form and the phone pane) and `browseMonth` (the two commands and the keys `[` and `]` in the list) in `list-view.ts`; `holdDetailsCursor`, `releaseDetailsCursor` and `leaveDetails` (3) in `transactions/utils/details-state.ts`; `endGridEdit`; `forgetStartedSearch`; `closeDebtForm` (4).
- **Found by the second search, `transactions`:** `editDetailsField` and `makeFieldCurrent` (`details-state.ts`), `unchooseTransaction`, `noteKeeping`, `noteLastStop`, `keepNewRow` in `edit-cell.ts`, and `dropWaits`, `endSwitch`, `forgetHeaderChanges`, `focusWhenDrawn` in `receipt-actions.ts`.
- **Found by the second search, elsewhere:** `chooseWallet`, `chooseItem`, `chooseCategory` and `choosePerson`, as `chooseEntry` does; `showCategoryTab`; `openDebtForm`; `forgetOpenedTab`; `askToRestore`; `offerUpdate`, `noteOfflineReady` and `notePersisted` in `pwa`. `OpenForm` is exported from the debts store for `openDebtForm`.

Staying, though they look like one of the above:

- **Opposite values, each written once:** `enterWaits`, `allAsked` and `changeAsked` on and off, `toList` on and off, `daysWait` added to and reset, `rowWaits` set and cleared.
- **Another meaning:** the month of a clicked tab is not the current month. The chosen row moved to the out half of a transfer opens nothing, unlike `chooseTransaction`. A line taken into a receipt leaves "just entered" with its refused marks, unlike `leaveEntered`. A saved category shows on its own tab with itself chosen, unlike `showCategoryTab`. The changes of the refused marks in the grid each do another thing.
- **A field of a larger change:** `paneOpen`, `searchFormOpen` or `chosen` beside other fields (opening the add pane, the advanced search, a row), and `header` with `enterWaits` when a header change is given up.
- **Not a store change of the app:** `transactions/pages/search-page-setup.tsx` is the setup of the page tests, and `setState` in the delete-profile dialog is React state.

No test was added or changed, and no lint rule. The tests of the eight touched features pass in Bun and in Vitest, also after the merge of the integration branch. Nothing the user can notice, so no changelog line.

