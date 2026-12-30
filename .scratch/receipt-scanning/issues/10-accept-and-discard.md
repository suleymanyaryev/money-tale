# 10: Accept and discard

**What to build:** With a proposal open I press Cmd+Enter (Ctrl+Enter on Windows and Linux), also while I type in a cell, and the receipt is saved with all its rows at once and stays open like a typed one. A row with no amount stops the save and takes me to it. "Discard the scan" asks first and leaves nothing. While a scan runs or a proposal is open, the browser asks before a refresh or a close; a restore or an exit in another tab drops the scan without that question.

Three things are new in the app. The cell editor takes Enter with any modifier today, so Cmd+Enter never reaches a command while a cell is edited. No page asks "Leave this page?" today. And a restore in another tab reloads this tab and an exit sends it to the profile choice: with the new question both would let me stay on data that is replaced or gone, so the scan is dropped and the listener removed first.

Spec: `../spec.md` (user stories 71 to 82, 86 and 88; The proposal, "Accepting"; Keys and commands; Testing Decisions 4). Read `CODING_STANDARDS.md` ("Tabs", "Keys", and what it says on saving and closing) and `docs/architecture.md` ("Failed writes") first.

**Blocked by:** 04, 06

**Status:** resolved

- [x] "Accept the scan" is `mod+enter` and works while typing, also while a cell or a header field is being edited. The cell editor leaves Enter with Cmd or Ctrl alone (today it takes it); a test presses the key with the field inside its `Pane`
- [x] The value being typed is kept in the store first, as leaving the cell keeps it. When it is refused, it stays in its cell with its reason and nothing is accepted
- [x] Then one write: the receipt exists, each transaction has its printed text, and the new shop and the new item names exist. The accepted receipt is the open one in all tabs, as after "Receipt: continue", and shows like a typed one
- [x] A row with no category is saved as "to finish". A row with no item is saved with no item, like a typed row: finished when it has a category
- [x] Accept with a row whose amount is empty or zero saves nothing, moves the cursor to the amount of the first such row and says why there
- [x] A write that the database refuses saves nothing, its sentence shows, and the proposal stays as it was
- [x] Accepting shows no Undo. It counts as rows entered (`noteRowsEntered`), so the offer of a backup comes as after typing
- [x] After accepting, the dashed frame is gone, the quick line is back, and the rows behave like typed rows
- [x] "Discard the scan" is in the palette with no key, asks "Discard this scan?", and after it no transaction exists and no item or shop the scan proposed; a name created by hand in a cell or in the header stays
- [x] "Accept the scan" and "Discard the scan" say with `usable` that they need a proposal that shows: while the details, the selection or the search form cover the add pane, or a dialog is open, neither runs
- [x] While the store holds a running scan or a proposal, the page listens to `beforeunload`, so a refresh or closing the tab asks first; with neither it does not listen. This is the app's first such question
- [x] A restore or an exit in another tab makes this tab reload or leave, as today. The scan is dropped and the listener removed before that, so the browser asks nothing and the tab cannot stay on replaced data
- [x] Exit pressed in this tab leaves the same way, without a question. A restore made in this tab drops the scan where it drops the unsaved rows
- [x] Page tests go through Accept and Discard by keyboard with the database functions replaced: Accept from a cell being edited, a refused value, a row with no amount, a refused write, Discard with its question, the listener set and removed

## Answer

All in `src/features/transactions` unless a path says otherwise:

- `utils/accept-or-discard.ts`: `acceptScan()` and `discardScan()`. Both leave the cursor in the quick line, as "Receipt: continue" does.
- `components/proposal-bar.tsx`: the bottom bar with both buttons. The commands press them (`useButtonCommand`), so they are usable exactly while the bar shows. The question is `components/discard-dialog.tsx`, with the words of the prototype.
- `utils/drop-scan.ts`: `dropScan()` empties the store. Accept, Discard and a restore in this tab call it.
- `hooks/use-ask-before-leaving.ts`: listens to `beforeunload` while the store holds a running or a ready scan. The app shell mounts it, so it works on every page. It follows the store itself and not the drawn page, so it is gone in the same moment as the scan.
- `src/shared/profile/unsaved-work.ts`: `dropUnsavedWork()`, which the exit and the restore of another tab call before they leave. `profiles` and `backup` cannot import `transactions`. A page that Back brings back whole and that has to reload calls it too.

Choices that the ticket leaves open:

- A value that was refused earlier and still stands in a cell or the header also stops Accept, and the cursor goes to it. Otherwise a second Cmd+Enter would save the old value and lose the typed one.
- Accept waits for every value still being kept, such as a new name that is being made. A second press meanwhile does nothing.
- An empty row (Alt+R) with no amount stops Accept like any other row.
- The reason of a row with no amount is the one there is, "Not kept: a row needs an amount".
- The question of Discard starts on "Keep it", so that a slip of Enter loses nothing (changed with ticket 17; it started on "Discard").
- On a phone the two commands are not usable while the list shows in the place of the pane.
- Enter with Cmd or Ctrl now does nothing in any cell editor and in "Create product". In a typed row it used to drop the edit.
- `Dialog` (`src/shared/ui`) no longer gives the keyboard to the first pane when another pane is about to take it. Without this, Discard ended in the list.

Checked by hand in Chrome with a real database, with the reading put in by a script: the question on a refresh, Accept from a cell, a row with no amount, Discard, and an exit with a proposal open in two tabs, which asked nothing. Not checked by hand: a restore in another tab, Safari and the desktop app. In a development build the cursor ends in the list after Accept and Discard, because React's StrictMode mounts each new pane twice. In a production build it is in the quick line.
