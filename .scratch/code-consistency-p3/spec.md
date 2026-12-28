# Code consistency, piece 3: shared parts

Status: ready-for-agent

Piece 3 of `.scratch/code-consistency/audit.md`: entries 6, 7 and 3, the merge part of entry 8, and the defect D7. Its "Decisions" section holds, and "The test for every spec" there was applied to every part below: what failed it is under "Out of Scope" with the reason. What the user sees was settled in a grilling on 2026-12-29, and its answers are in this spec. Code layout and import rules: `docs/architecture.md`. Review rules: `CODING_STANDARDS.md`.

## Problem Statement

A few things on screen behave in a way I do not expect, and each comes from a part that was copied instead of shared.

- Once I press Merge on a category, an item or a list entry, "Merge into" cannot be closed. There is no Cancel, and Escape does nothing.
- The open "Merge into" stays in the background. When I choose another row and come back, also with the arrow keys, it shows again and pulls the keyboard out of the list. On categories and items it is still open after I leave the page and return.
- On categories, "Merge into" sits inside the Save form, so typing in it clears the form's refusals and Enter in it saves the category.
- While a backup is being restored, Cancel and Restore look live and do nothing. Deleting a profile, in the dialog beside it, disables its buttons and reads "Deleting…".
- The delete-profile dialog is narrower than the other two dialogs, and its buttons scroll away with the content.
- With an input method, the Enter that confirms the composed text also takes a suggestion, saves the line or commits the cell, in the quick line, in a cell, in the product Move and Merge field and in the item field of "Create product".
- In the change form of a selection, after I type a text that matches nothing, the first Escape does nothing I can see.

In the code: three dialogs each write the same backdrop and popup; five list rows write the same button with the same Safari comment; five phone Back buttons are the same four lines; six inputs copy the classes of `TextField`; the merge select has three copies of its store, its opener and its markup; and a request to open something has four shapes.

## Solution

Each of those parts is written once, and the copies use it.

- **Merge** can be cancelled, with a Cancel button and with Escape, and it closes when I choose another row or leave the page. On categories it stands outside the Save form.
- **Dialogs** have one look: the same width, the title, a small description, and the buttons in a footer that stays. The restore dialog shows that it is working.
- **A field with suggestions** ignores its keys while an input method composes. Every field otherwise keeps the keys it has today.
- **The change form** leaves for the list on the first Escape when no suggestions show.
- **List rows, the phone Back button and the text inputs** look and act as today, except that the product Move and Merge field is 36px tall on desktop, like every other text field.

## User Stories

### Merge

1. As the user, I want a Cancel button beside "Merge into" on categories, items and the five lists, so that I can change my mind.
2. As the user, I want Cancel to close "Merge into" and put the focus on the Merge button, so that the keyboard keeps working.
3. As the user, I want Escape in the "Merge into" field with its popup open to close only the popup, as today.
4. As the user, I want Escape in the field with its popup closed, on "Merge into X" or on Cancel, to close "Merge into" and put the focus on the Merge button.
5. As the user, I want Escape elsewhere in the pane to do what it does today, so that the merge select adds no key outside itself.
6. As the user on a phone, where the field is the browser's select, I want Cancel as the way out.
7. As the user, I want Merge pressed after a cancel to open "Merge into" with nothing picked.
8. As the user, I want Merge pressed, or its key, while "Merge into" is open to put the focus back in the field with my pick kept, as today.
9. As the user, I want "Merge into" to be closed when I choose another row with the mouse, so that the next row starts clean.
10. As the user, I want the keyboard to stay in the list when I arrow onto a row whose "Merge into" I had opened, so that the arrows keep moving through the list.
11. As the user, I want "Merge into" to be closed when I return to Categories or Items from another page.
12. As the user, I want "Merge into" to be closed when I return to a list tab and choose the same entry again.
13. As the user, I want typing or picking in "Merge into" on a category to leave the form's refusals as they are.
14. As the user, I want Enter in "Merge into" on a category not to save the category.
15. As the user, I want "Merge into" on a category in the same place on screen as today, under the Merge, Archive and Delete buttons.
16. As the user, I want no hint line under "Merge into".
17. As the user, I want a merge that goes through to read `“Bread” merged into “Pastry”.` with Undo, the kept row chosen and "Merge into" closed, as today.
18. As the user, I want a refused or failed merge in the message at the bottom, with "Merge into" still open and my pick kept, as today.
19. As the user, I want the targets on offer, their order, the "Parent / Child" labels, the placeholders, the label of the confirm button and every refusal text as today.
20. As the user, I want the Merge button and the Merge command available exactly where they are today.
21. As the user, I want a product's Merge and Move to keep their typed field, as today.

### Dialogs

22. As the user, I want Cancel and Restore disabled while a backup is restored, with Restore reading "Restoring…", so that I can see it is working.
23. As the user, I want Escape and a click outside the restore dialog to do nothing while it restores, as today.
24. As a keyboard user, I want the focus to stay inside the restore dialog when its buttons are disabled.
25. As the user, I want the restore dialog to open with the focus on Cancel or Close, or in the password field of a protected file, and to give the focus back to where it goes today when it closes.
26. As the user, I want the delete-profile dialog as wide as the other two, with Cancel and Delete in a footer that stays, under a line.
27. As the user, I want Enter in the confirm field of the delete-profile dialog to delete, as today, though the button is now in the footer.
28. As the user, I want the delete-profile dialog to keep "Deleting…", its read-only field and its refusal text, and to give the focus to the profile's row, or the next row once the profile is gone, as today.
29. As the user, I want the description under a dialog's title small and not muted in all three dialogs.
30. As the user, I want the shortcuts dialog to open with the focus on its list so that the arrows scroll, and to give the focus back to where I was, or to the pane when that is gone, as today.
31. As the user, I want the app's shortcuts held while any of the three dialogs is open, as today.
32. As the user, I want the command palette as it is.
33. As a screen reader user, I want every dialog to have its title, and its description where it has one today.

### Fields with suggestions

34. As the user of an input method, I want the Enter that confirms composed text in the quick line not to take a suggestion and not to save the line.
35. As the user of an input method, I want the same in a cell of the grid, the details, the transfer details and the receipt: the Enter that confirms composed text does not complete, commit or move.
36. As the user of an input method, I want the same in the product Move and Merge field: the confirming Enter does not move or merge.
37. As the user of an input method, I want the same in the item field of "Create product": the confirming Enter creates nothing, and Tab during composition creates nothing.
38. As the user of an input method, I want the arrows and Escape to do nothing in those four fields while I compose, so that I can choose among the method's own candidates.
39. As the user, I want the next Enter after composing to do what Enter does today.
40. As the user, I want every other key of the seven fields as today: Enter, Tab, Escape, the arrows, a click and leaving the field.
41. As the user, I want one Escape in a value field of the change form to move the keyboard to the list when no suggestions show, with my typed text kept.
42. As the user, I want the first Escape in that field to close only the popup when suggestions show, as today.
43. As the user, I want Escape in a chip field of the advanced search as today: with text typed it clears the text, also when nothing matches, and with the field empty it closes the advanced search.

### Rows, Back and text inputs

44. As the user, I want the rows of wallets, debts, categories, items and the lists to keep their height, padding, text, separators and chosen look.
45. As the user in Safari, I want a clicked row to take the focus so that the arrows work, as today.
46. As the user, I want the transaction rows, the receipt rows and the profile rows as they are.
47. As the user on a phone, I want the Back button of wallets, categories, items, debts and the lists to read the list's name and clear the choice, as today.
48. As the user on a phone, I want the Back button of transactions to read "Back to the list" and keep the chosen transaction, as today.
49. As the user, I want the limit field, the search line, the counted amount, the reminder days and the icon search to look as today.
50. As the user, I want the product Move and Merge field 36px tall on desktop, like the other text fields.
51. As the user, I want the item field of "Create product", the cell editor, the slip field, the chip field and the product cell to keep their own look.

### Requests

52. As the user, I want Count as today: it opens from its button or its key, closes with Cancel, Escape, Record, another wallet or leaving the page, and gives the focus to the Count button.
53. As the user, I want Settle and Forgive as today: one form open at a time, the focus on its first field with the text selected when asked again, the focus on its own button after Cancel or Escape and on the name after a save, and a form asked for by key before the wallets have loaded still opening.
54. As the user, I want "select all", "change" and "transactions to finish" as today, also when called from another page.

### What I see in the code

55. As the developer, I want one `Dialog` that holds the shortcuts, draws the backdrop, the popup, the title, the description and the footer, and returns the focus, so that a dialog states only its content.
56. As the developer, I want one `ListRow`, so that the Safari focus and the chosen look are written once.
57. As the developer, I want one `BackToList`, so that the button the pane's start skips is written once.
58. As the developer, I want the input of `TextField` as a part of its own, so that an input without a label above it does not copy classes.
59. As the developer, I want one merge part with one store and one opener, so that categories, items and lists do not each hold a copy.
60. As the developer, I want a request to be a counter, with a target when it needs one, so that Count, the merge select and the debts forms read alike.
61. As an agent that adds a dialog, a list or a request, I want these parts and the request shape described in `docs/architecture.md`.

## Implementation Decisions

### `Dialog`

- One component in `shared/ui`. It is mounted only while open: its parent renders it conditionally. It holds the app's shortcuts while mounted.
- It draws the backdrop and the popup with the look the shortcuts and restore dialogs have today: 448px at most, 10dvh from the top, 80dvh at most, the body in the scroll area, and a footer that stays, with a line above it. No width or size option.
- It takes the title, an optional description, the footer's buttons, the body as children, what to do when it is asked to close (Escape or a click outside), and optionally where the focus starts and where it goes back. A dialog that must not close while it works ignores the ask itself, as delete profile and restore do today, so there is no busy flag.
- **Description:** small and not muted. This changes the shortcuts dialog (muted today) and the restore dialog (normal size today).
- **Focus back:** with no place given, to what had the focus when the dialog opened if it is still in the page, otherwise to the active pane. This is the shortcuts dialog's present rule made the default. Delete profile passes its row. The restore dialog must end where it does today, which its present tests check.
- **Shortcuts dialog:** rendered only while open, in place of a root that is always mounted. Its content keeps its own spacing.
- **Delete profile:** takes the shared width and footer. Its buttons leave the form, so Delete is tied to the form as the restore dialog's Open button is today.
- **Restore:** the dialog is told that it restores. Cancel and Restore are then disabled and Restore reads "Restoring…". The keyboard is kept in the dialog by the smallest means that works, as delete profile does by moving it to its field.
- **The command palette** keeps Base UI directly. The profile menu is a menu and is not touched.

### `ListRow`

- One component in `shared/panes`, beside the arrow and Enter keys of a list. It is the button of a row: whether it is chosen (`aria-pressed`), whether it is the list's Tab stop, the focus it takes on a click before it chooses, its key handler, and the classes all five share (full width, left text, the inherited corners, the inner focus ring, the hover and the chosen look).
- Height, padding, gap and content stay with each caller, passed as classes and children. No size option.
- Its five users: the rows of wallets, people in debts, categories, items and list entries. The `li` around each row, with its separator, stays with the caller.
- The transaction row, the receipt row and the profile row are not rows of this kind and stay.

### `BackToList`

- One component in `shared/panes`: the phone Back button of a pane 2, with the arrow, the caller's label and the caller's action, hidden from the desktop width up, and marked so that the pane's start skips it.
- Its five users: wallets, categories, items, debts and the lists.
- The transactions feature keeps its own Back button: it has other words, another margin, is not skipped by a start, and hides the pane without clearing the choice.

### The input of `TextField`

- The `input` with `TextField`'s look becomes a component of its own in `shared/ui`, and `TextField` uses it. It adds no label, wrapper or error.
- Its six other users: the limit field, the search line, the counted amount in Count, the reminder days, the icon search and the product Move and Merge field. Each keeps what it adds today (width, right-aligned digits, the room for an icon, the dimmed look when disabled, `type="search"`).
- The product field loses its own 32px height on desktop and becomes 36px.
- The item field of "Create product" keeps its compact look. The cell editor, the slip field, the chip field and the product cell have looks of their own and stay.

### The merge part

- One part in `shared/panes`: a store with the id of the row that Merge was asked for and a counter, the function that asks, and the component that shows "Merge into", the `Combobox`, the "Merge into X" button once a target is picked, and Cancel.
- The component takes the row's id, the placeholder, the options, what to do with the picked target, and the Merge button to give the focus back to. It has no flags.
- It is open from the first request for its row after it was mounted until it is cancelled, as Count is. A page mounts the pane of a row anew when another row is chosen, so the choice of another row and leaving the page close it with no code of their own. A request made before the part was mounted is not for it.
- Asked again while open, the field takes the focus and the pick is kept.
- Escape closes it only from inside it and only when the `Combobox`'s popup is closed. Telling the two apart is done by the smallest means the `Combobox` allows.
- The Merge button stays in each feature's action bar and calls the shared function. Each feature still computes its own choices and labels in its `logic`, and its own merge action.
- The three feature stores and the three openers are deleted. The merge commands call the shared function, with their `usable` rules unchanged.
- **Categories:** the action bar moves out of the category form and stays in the same place on screen.
- Products keep their typed field.

### Requests

- A request is a counter in a store, raised each time something is asked for, with a target beside it when more than one part could answer. Count is the model and does not change.
- **The merge select** takes this shape through the merge part.
- **The debts forms:** the store keeps which form is open and gains a counter that takes the focus, in place of a new object each time. Nothing changes on screen.
- **No shared hook.** Count and the merge part would be its only two users, so the merge part repeats Count's few lines.
- `docs/architecture.md` describes the shape, and names what is not a request: a boolean that stays up (state), the "waits" fields (a queue), and a request that must be kept until it is answered.

### Fields with suggestions

- **No merged hook.** The seven fields already share the popover, the highlight and the keys for the arrows and Tab. A hook for all seven would need flags for who owns the text, an open state, the focus on showing, and an input against a textarea.
- **Input method (D7).** The key handler returns at once while the event is composing, in the three places that lack it: the shared suggestion hook, the quick line and the cell editor. The wrapper of "Create product" has a Tab branch of its own before the hook, which gets the same check. The name-field hook, the search line and the palette have it already.
- **Escape in the change form.** In the name-field hook, Escape is taken only when it has something to close. The value field of the change form has nothing to close when no suggestions show, so the key reaches the selection pane. The chip field of the advanced search still clears typed text on Escape when nothing matches.

### Lint

None. The audit's decisions add no rule in this piece, and cut the rule against raw elements.

### Documents

- `docs/architecture.md`: `Dialog` and the bare input under `shared/ui`; `ListRow`, `BackToList` and the merge part under `shared/panes`; the request shape; and that a dialog, a list row and a phone Back button are made from these.
- No change to `CODING_STANDARDS.md` or `GLOSSARY.md`, and no ADR. The skill "add a page with a list and a pane" comes after piece 4.

### Tabs

Whether a merge select or a dialog is open is held in the tab's memory only. Another tab sees nothing, a refreshed or reopened tab starts with it closed, and nothing new is stored. A row deleted in another tab still closes its pane, and a picked target deleted there still empties the field, as today.

## Testing Decisions

A good test here presses the key or the button a user would and checks what then shows and where the focus is. It does not check which shared part was used.

- **The primitives, as components.** `Dialog`, `ListRow`, `BackToList`, the bare input and the merge part each get a test and a story beside them. `Dialog`: Escape and a click outside ask to close, the shortcuts are held while it is mounted, and the focus goes back to the opener, or to a given place. `ListRow`: a click focuses and chooses, and the chosen state is said. The merge part: it opens on a request for its row, not on one made before it was mounted or for another row; Cancel and Escape close it and focus the Merge button; Escape with the popup open closes only the popup; a second request keeps the pick.
- **The dialogs.** The present tests of the restore, shortcuts and delete-profile dialogs keep passing without a change to what they expect, apart from the width and the description. The restore dialog gains: while it restores, both buttons are disabled, Restore reads "Restoring…" and the focus is inside the dialog.
- **Merge, at the page.** The present page tests of categories, items and the five lists each gain: Cancel closes and focuses Merge; another row chosen and the first chosen again shows no merge select and leaves the focus on the row. Categories also: a refusal on the form stays when a target is picked, and Enter in the merge field does not save.
- **Input method.** A component test sends a key down with `isComposing` to the quick line, the cell editor, the product target and "Create product", and checks that nothing was taken, saved, committed or created, then that the same key without it acts. The cell editor has a test file; the quick line and "Create product" get one.
- **Escape in the change form.** A new component test: unmatched text, one Escape, the keyboard is on the list and the text is kept; with suggestions showing, the first Escape only closes them. A test of the advanced search's chip field checks that Escape still clears unmatched text.
- **Requests.** The present tests of Count and the debts forms pass unchanged.
- **Looks.** `pnpm story:shot` pictures are read in both themes for the three dialogs, one list of each of the five kinds, a pane 2 at the phone width with its Back button, and the six inputs. Each is compared with a picture taken before the change; only the dialog width, the dialog descriptions, the delete-profile footer and the product field's height may differ.
- **e2e.** `e2e` is searched for the words of the touched screens before a text changes ("Restore", "Merge into", "Cancel"). No new flow.
- Every test passes in both Bun and Vitest.

## Out of Scope

- **One hook for the seven fields with suggestions.** Fails the test: flags. The fields keep their keys.
- **The three transactions booleans** ("change", "select all", "to the list"). Each is kept until answered, also from another page, and "to the list" is read as state. A counter would need a second number to know what was answered.
- **A shared request hook.** Two users.
- **`EmptyState`, `Checkbox`, `Radio`, tabs, and a lint rule against raw elements.** Cut in the audit's decisions.
- **The keys of the seven fields**, and their five hint lines. Making them alike is a redesign.
- **The row looks:** heights, padding, separators, text weight. Also the Safari focus of the transaction and profile rows.
- **The Merge button where the command is unusable**, with no reason shown, and a parent offered its own children. The disabled button with its reason is piece 4.
- **Where the focus is after a merge.** As today.
- **The wording of the merge refusals.** Entry 11 is not scheduled.
- **Count's dropped request while its page loads**, and the store read with `subscribe` for the next focus. Neither was named to change.
- **`KeyPill`'s typed id.** Not in the audit's decisions for this piece.
- **D2** (piece 4).

## Further Notes

- **Changelog.** This is a spec, so its tickets add no lines, and the changelog session comes after the last ticket. Candidate lines: "Merge into" can be cancelled, and closes when another row is chosen; the restore dialog shows that it is working; confirming text of an input method no longer takes a suggestion or saves; the first Escape in the change form of a selection goes to the list. The dialog width and the 4px of the product field are too small for a line.
- **Where this differs from the audit's words.** The audit says "one shared `useSuggestionField`", and lists the booleans that an effect lowers among the requests to change. Both fail its own test, as above. It counts four dialogs and five Back buttons: there are three dialogs and the palette, and a sixth Back button in transactions that stays.
- **Same names.** The transactions feature has a `BackToList` and a file `list-row.tsx` of its own. The shared parts take the audit's names; the two in transactions are not renamed here.
- **Every and no.** Before the tickets are saved, each of these is searched in the code as it is, and each hit is changed by a ticket or named as staying: every use of Base UI's dialog outside `shared`; every row button with the Safari comment or the chosen look; every button marked for the pane's start to skip; every `input` that repeats `TextField`'s classes; every key handler that reads the suggestion keys; every read and write of the three merge stores and of the debts form store.
- **Not run.** Two facts were read from the code and not seen in a browser: that Enter in a category's merge field saves the category, and that arrowing onto a row with an open merge select moves the keyboard. The ticket that fixes each walks it first.
- `/retro` runs after this piece, as the audit says.
