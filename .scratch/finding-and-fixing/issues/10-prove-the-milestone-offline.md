# 10: Prove the milestone offline

**What to build:** One end-to-end test runs the milestone offline and by keyboard only, and the documents say what was built.

Spec: `../spec.md` (Testing Decisions: the end-to-end test; Further Notes: When this ships).

**Blocked by:** 05 (The advanced search), 08 (Change the other fields of many), 09 (Quick with 20,000 transactions)

**Status:** resolved

- [x] The end-to-end test, offline and without the mouse: find by the line, add a filter in the form, reload, select all, change the category, undo, finish one "to finish" line, delete several and undo
- [x] Every done-when line of the milestone file is proven by a named test, and its box is ticked
- [x] The common list in the milestones README is checked, at phone width in an emulated phone and in light and dark
- [x] The feature scope says what the text search covers, how filters combine, which fields can be changed for many, and that a refusal changes nothing
- [x] `GLOSSARY.md` has **Filter** and **Selection**; `docs/architecture.md` is up to date where the Transactions feature and the database layer grew
- [x] `pnpm check` and the end-to-end tests pass

## Comments

### The done-when lines and their tests

Page tests are in `transactions-search`, `advanced-search`, `transactions-selection` and `transactions-change.test.tsx` of `src/features/transactions/pages/`, database tests in `src/db/find.test.ts` and `src/db/many-transactions.test.ts`. "End to end" is `e2e/finding-and-fixing.test.ts`, which runs in Chrome and WebKit.

| Line | Proven by |
|---|---|
| Every filter works alone and together | `find.test.ts`: "each filter alone", "text", "dates", "amounts", "a period", and "combines all fields" with all fourteen at once |
| The total is shown and changes with the filters | page: "is of all matches, also those not drawn, and changes with the filters"; `matches-total.test.ts`; end to end |
| "To finish" opens with one shortcut, and a line leaves when its mark is cleared | page: "comes with prefix q in place of all filters, with the keyboard on the first match", "comes from any other page", "loses a line whose mark is cleared, with its details still open, and Down goes on"; end to end |
| The category of fifty is one action and one undo | `many-transactions.test.ts`: "gives fifty transactions a category at once, and one undo puts all back as it was"; page: "has one undo, which brings the selection back too" |
| A transfer found through one wallet shows that half, and an edit changes both | `find.test.ts`: "is found through the wallet of either half, by that half"; page: "is one row, and with one wallet it is the half of that wallet", "is changed whole when it is found through one wallet" |
| Changing many refuses what a kind of row may not have | `many-transactions.test.ts`: "refuses %s on a transfer, by any of its rows" (with the item), "refuses %j on a fee found alone", "refuses %s on a debt transaction", "refuses %s on a line of a receipt", "writes nothing when any refuses, and gives each one that does with its reason" |
| Quick with 20,000 transactions | `e2e/twenty-thousand.speed.ts`, "finding". It prints times and sets no limit itself. Run again on the finished build with 5 repeats: no search over 200 ms, the slowest 141 ms. Ticket 09 has the full numbers |

### The common list of the milestones README

Its boxes stay empty there, as the list is for every milestone.

| Line | Checked by |
|---|---|
| Keyboard alone, and in the palette | End to end uses no mouse. The six new commands were looked up in the palette of the built app |
| Network off | End to end, with the server stopped |
| Phone width | The built app in Chrome's emulated phone, 375 wide with touch. **Not on a real phone.** No page scrolls sideways |
| Light and dark | Pictures of the search line with suggestions and with an unreadable word, the total, the advanced search, the selection, a refused change, the change of a note and the "to finish" list, each at 1280 and at 375 wide, in both themes; and the story tests |
| A delete can be undone | End to end; "has prefix d and one undo, and the keyboard goes to the row after them" |
| Data from the previous milestone opens | Data made with the build of b57ef21 was opened, found and selected in this build. No table changed |
| Backup | From milestone 12 on |
| Money logic and one main flow | `matches-total.test.ts`, `many-transactions.test.ts`; end to end |

`prefix /`, `prefix \` and `prefix q` were pressed in the built app with key events as the Russian layout of a Mac gives them (`и`, then `.`, `ё` and `й`), from another page. All three work, and no character lands in a field. The layout itself was not switched on in the system.

### Found and fixed

After a line left the "to finish" list, Esc brought the month back with the keyboard on the next line, but with the line before still the current one. `x` and `prefix d` then took a row that did not have the keyboard. Esc now puts the keyboard on the current row: "has the keyboard on the current row of the month after Esc, not on the one it went on to".

### End-to-end runs

`pnpm build && pnpm e2e` ran three times over: 62 of 63 tests passed in the first run, all 63 in the next two. One more is skipped, as it is only for Safari. The one failure was "asks before updating and never interrupts typing" of milestone 1 in WebKit, which ran out of its 30 seconds. It is not of this milestone: alone it takes 8 seconds and passed 5 of 5 times on this build and on that of b57ef21. Among all tests at once it takes 26 seconds, so it can fail again on a busy machine. It was left as it is.

The suite needs the WebKit of the installed Playwright. It was missing, so before that every WebKit test failed at once. `pnpm exec playwright install webkit` puts it there, as the README says.

### The review of the milestone and its fixes

Bugs, each with a test that failed before the fix:

- **S1 fixed.** An undone change selects again only rows that the list has, or that the undo itself puts back. The selection never holds a row that does not show.
- **S2 fixed.** When the list becomes another one (search, form, month, wallet, `prefix q`, a filter in the URL) without the chosen transaction, that one is let go at once, also while the line still has the keyboard. `prefix d` does nothing while the list waits for the matches. A line that an edit takes out of the list keeps its details open.
- **S3 fixed.** A delete or a change is ignored while one of the same transactions is still being deleted or changed. This holds for the button, `prefix d`, the palette, a change and a delete that overlap, and the delete of a single transaction. A delete that ends after the list became another one leaves the selection there alone.
- **S4 fixed.** Categories of one name are offered as "Other (expense)" and "Other (Food, expense)", and the picked id is given. The bare name gives nothing. The other fields of the form have unique names. The filters take every category of the name, as before.
- **S5 fixed.** The first arrow goes on from the row with the keyboard, in a plain month too. One step fewer is needed there than before, so page tests and one end-to-end test of earlier milestones changed.
- **S6 fixed.** Opening the add pane, starting a receipt or adding a row during a search leaves the month as it was.
- **S7 left.** No code change was asked for.

Standards:

- **T1 fixed.** Comments that say what the code does are gone.
- **T2 fixed.** `setReceiptUnfolded`.
- **T3 fixed.** `use-name-field.ts` has the keys of the change form and of the advanced search, with the guard for an input method. The search line keeps its own: there Shift+Enter takes a name too, and its text is a whole line.
- **T4 fixed.** `withNamesThatExist` and `setGivenLinks` in `src/db/transactions.ts`. When a person and an event or shop of a deleted transaction are both gone, the refused undo now names the event or shop first.
- **T5 fixed.** `use-list-keys.ts` and `use-list-scroll.ts`.
- **T6 fixed.** `limit-input.tsx`.
- **T7 fixed.** `ColumnField` in the database layer, `useTransactionSearch` in the feature.
- **T8 fixed.** `matchesAny`.
- **T9 fixed in part.** The search hook no longer lists the fields. The form keeps its own list, as its order and labels are its own.
- **T10 fixed.** Both numbers have their digits grouped.
- **T11 fixed.** Four files, which share `search-page-setup.tsx`.

Also found and fixed: the palette offered "Transaction: delete" and "Batch: delete the row" on other pages, where nothing shows what they delete.

Found and left: the quick line, a grid cell and a field of the details still take the first of two categories of one name. This is from an earlier milestone. It is GitHub issue #33.

The times with 20,000 transactions are as in ticket 09: every median but opening the app is at most 125 ms. One of 15 runs of `>0.01` took 348 ms. Measured again on the merged code with 30 runs of each search: none of the 240 took over 200 ms, and the worst was 153 ms (`>0.01`), so that one run was not repeated.

### Hands-on test

A tester used the finished app by hand. Fixed after it, each with a test that failed before:

- After a line left the list with its details open, `prefix d` in the list deleted that line and not the row with the keyboard. Now `prefix d`, `x` and the highlight agree, from the palette too. With nothing chosen, `prefix d` deletes the row with the keyboard, where it did nothing before.
- Deleting such a line from its details sent the keyboard to the first row. It goes to the row after the line, else the one before.
- The filter chips of categories that share a name are told apart, in the line and in the form.
- The advanced search refuses an amount or date range the wrong way round.
- Shift and a click selects the whole range, not only the clicked row.

The layout of the selection on a phone is left. It gets a GitHub issue.
