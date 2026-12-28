# Code consistency, piece 2: failed writes, refused values and the form conventions

Status: resolved

Piece 2 of `.scratch/code-consistency/audit.md`: entries 1, 4 and 5, with the defects D4, D6 and D8. Its "Decisions" section holds, and "The test for every spec" there was applied to every part below: what failed it is under "Out of Scope" with the reason. What the user sees was settled in a grilling on 2026-12-28, and its answers are in this spec. Code layout and import rules: `docs/architecture.md`. Review rules: `CODING_STANDARDS.md`.

## Problem Statement

When a write fails, what I see depends on which screen I am on, and sometimes I see nothing.

- Reminder days and its Off box, the sidebar fold, the date and the wallet of the add pane, and the typed text of the quick line are saved with no catch. When the save fails the control goes back and nothing says why.
- A failed theme save has a box of its own at the top of the page, which stays until closed. Every other failed action is in the message at the bottom.
- A failed main currency save in Settings has a red line of its own under the options.
- The rate form shows "The rate could not be saved. Try again." also when `src/db` gave a reason, such as "The main currency has no rate of its own."
- A taken wallet name leaves `src/db` as `wallets already has "Cash" in name`, and two places in the wallets feature replace that text, each with other words.
- On the wallet, category, item, entry and rate forms, Save can be pressed again while the first save runs. In Count and the debts forms it cannot.
- On some forms typing clears every refusal, on some only the named fields, and in Forgive nothing.
- A refusal under a text field is not said by a screen reader when it appears. A `Select` or a `Combobox` cannot show a refusal at all, so Forgive shows "choose a category" above its buttons, away from the field.
- The message of a whole form is normal size, a field's is small.

In the code, the catch that tells a refusal from a failure is written by hand in 11 files, in four shapes, and nothing stops a fifth.

## Solution

A failed write is reported in one of three ways, and a tool refuses a fourth.

- **A row action or a settings write** reports in the message at the bottom. The theme, the main currency in Settings and the five quiet settings writes join it.
- **A form with a Save button** shows a taken name under Name, any other refusal above Save, and "… could not be saved. Try again." for a failure with no reason. One helper does this for every form.
- **An edit in place** (a cell, a line, a name made while typing) shows the reason where it shows today. One helper returns the reason.

A refusal that appears after a submit is one small red text, said at once by a screen reader, and every field primitive can show one. The forms follow one set of conventions, written into `docs/architecture.md`, and a skill "add a form" points at the reference files.

## User Stories

### What I see when a write fails

1. As the user, I want "Could not save the theme." in the message at the bottom when a theme save fails, with the page changed back, so that it is reported where every other failure is. The box at the top is gone.
2. As the user, I want the chosen theme option in Settings to return to the saved one when the save fails, as today.
3. As the user, I want "Could not save the reminder." when Reminder days or its Off box cannot be saved, with the field showing the saved number again, so that I know my change was not kept.
4. As the user, I want "Could not fold the sidebar." when the fold cannot be saved, with the sidebar as it was.
5. As the user, I want "Could not change the date." when the add pane's date cannot be saved, whether I used the buttons, the calendar or the keys.
6. As the user, I want "Could not change the wallet." when the wallet of the list cannot be saved.
7. As the user, I want "Could not keep the typed line." when the text of the quick line cannot be saved, again on each key while the database fails.
8. As the user, I want "Could not save the main currency.", or the reason from the database, in the message at the bottom when I choose a main currency in Settings and the save fails, with the options back on the saved currency.
9. As the user, I want the first start question to keep its red line "Your choice could not be saved. Try again." above Continue, as today.
10. As the user, I want the Storage row in Settings to keep reading "No, the browser may clear it" after "Ask again" is refused, with no message, since the row is the answer.
11. As the user, I want the automatic backup's failure to keep its own message that stays until closed, as today.
12. As the user, I want every failure message to go after 6 seconds like the other messages at the bottom.

### What I see in a form

13. As the user, I want "Another wallet already has this name." under Name when I save a wallet with a taken name, with the cursor still in Name and my text kept, as today.
14. As the user, I want "Not undone. Another wallet already has this name." when I undo the delete of a wallet whose name was taken in the meantime.
15. As the user, I want any other reason from the database (such as "An archived wallet cannot be changed. Bring it back first.") above Save, as today.
16. As the user, I want "The wallet could not be saved. Try again." above Save when the save fails with no reason, as today, and each other form to keep its own such sentence.
17. As the user, I want the rate form to show the reason from the database above Save, so that "The main currency has no rate of its own." is not hidden behind "Try again."
18. As the user, I want Save on the wallet, category, item, entry and rate forms to dim while the save runs, with its label unchanged, so that a second press does nothing.
19. As the user who reached Save with Tab, I want the focus still on Save after the save, so that the keyboard keeps working.
20. As the user, I want typing in any field, or choosing in any select, to clear every refusal on that form, also the form's own message.
21. As the user, I want Forgive to mark Category with a red border and show the reason under it when I press Enter with no category, and choosing one to clear it.
22. As the user, I want the message of a whole form to be the same small red text as a field's.
23. As the user, I want Cancel and Escape exactly where they are today: both on Count, the debts forms and the new profile, Cancel alone on the rate form, and neither on the forms that are the pane.
24. As the user, I want the rate form of a card with no rate today to stay open after a save, as today.

### What I hear

25. As a screen reader user, I want a refusal that appears after a submit said at once, in every text field, date field, select and combobox, in the product cell and the product target, and for a whole form.
26. As a screen reader user, I want the reasons that appear while I type to keep waiting their turn: "Not kept: …" under the grid and on the receipt, the reason under the search line, the row reason in the details form, and Difference in Count.

### What I see in the code

27. As the developer, I want one helper for a form save, so that no form writes its own catch.
28. As the developer, I want one helper that returns the reason of a refused edit in place, so that the cell, the entered line, the name made while typing and the product cell share the catch.
29. As the developer, I want the theme to use `attempt`, so that its store, its component and their test are deleted.
30. As the developer, I want `src/db` to throw the sentence for a taken wallet name, so that no feature rewrites a text from `src/db`.
31. As the developer, I want one `FieldError`, so that the red paragraph is not written by hand.
32. As the developer, I want `Select` and `Combobox` to take `error` like `TextField` and `DateField`, so that a refused choice shows at its field.

### What keeps it so

33. As the developer, I want lint to refuse `instanceof IntegrityError` and `instanceof NameTakenError` in features, `app` and `routes`, with a message that names the three ways, so that a fourth fails `pnpm check`.
34. As the developer, I want the rule to land with no exception and no disabled line.
35. As an agent that adds a form, I want the conventions in `docs/architecture.md` and a skill "add a form" that names the reference files, so that I copy the right form.

## Implementation Decisions

### The three ways

- **`attempt` is unchanged.** It shows the reason of an `IntegrityError`, or its failure text with a full stop, in the shared message.
- **The form save helper** lives in `shared/form`. It runs the save and, when it throws, sets the error: a `NameTakenError` on the field `name` with the error's own text, another `IntegrityError` on the form with its text, anything else logged and set on the form as the failure sentence the form gives, followed by "Try again." It tells the form whether the save went through, so that the form does what comes after (reset, close). It has no option flags. Its users today: the wallet, category, item and entry forms, Count, the shared shell of the debts forms, and the rate form.
- **The helper for an edit in place** lives in `shared` beside the errors. It runs the write and returns nothing, or the reason: the text of an `IntegrityError`, or the fallback text its caller gives, after logging. Its users today: keeping a cell, entering a line, making a name while typing, and the product cell. Each keeps its present return shape and its present fallback words around it.
- **`undo`** stays as it is.

### What moves to `attempt`

- **Theme.** The save shows the theme at once, saves through `attempt` with "Could not save the theme", and changes back when the save fails and no newer choice was made. It still tells its caller whether it was saved, so the option in Settings returns. The theme error store, its component, its mount in the app shell and its test are deleted.
- **Main currency in Settings.** Choosing an option saves through `attempt` with "Could not save the main currency". The red line under the options goes. The first start keeps its line and its disabled button with a plain catch that tests no error class, since it shows one fixed sentence. The hook the two share today is deleted if only one user is left.
- **The quiet writes (D6).** Each is wrapped where the write is made, so every caller reports alike: reminder days and Off ("Could not save the reminder"), the sidebar fold ("Could not fold the sidebar"), the add pane's date, set or stepped ("Could not change the date"), the wallet of the list ("Could not change the wallet"), the text of the quick line ("Could not keep the typed line").
- **Asking for persistent storage** gets only a catch that logs.
- **The automatic backup** keeps its own message: the one named exception.

### Refusals from `src/db`

- **Taken wallet name (D8).** Saving and restoring a wallet give the name check the sentence "Another wallet already has this name." The wallet form shows the error's text like the other forms, and the rewording in the undo of a delete is deleted.
- **Rate form (D4)** gets the helper, and with it the branch it lacks.
- The two `instanceof` tests inside `src/db` (categories, many transactions) stay.

### `FieldError`

- One component in `shared/ui`: a paragraph with `role="alert"`, small and red, that takes an `id`. No size or role option.
- Inside `TextField` and `DateField` in place of their own paragraph. `Select` and `Combobox` get an `error` prop that shows it under the field, sets `aria-invalid` and `aria-describedby`, and draws the red border.
- It replaces the hand-written paragraph for a whole form in the wallet, category, item, entry, Count, debts and rate forms, in the first start question and in the delete-profile dialog, and the paragraphs of the product cell and the product target.
- **Staying as they are**, with `role="status"` and their small bold look, because they appear while typing: the "Not kept: …" lines of the grid and the receipt, the reason under the search line, the row reason of the details form, and Difference in Count. The reason of "Create product" in the add pane appears after Enter or Tab and already has `role="alert"`; it keeps that and its small bold look, which the other reasons of the add pane have. The refused-change box and the data-not-opened page are not field refusals and stay.
- Forgive passes the category's refusal to its `Select` and no longer to the form's message.

### Form conventions

Written into `docs/architecture.md`, and made true in the present forms:

- A form on a stored row uses `values` with `keepDirtyValues` and `keepErrors`. The rate form gains `keepErrors`. Count, Forgive, New profile and Rename profile have no row that changes under them while open and keep `defaultValues`.
- Save is disabled while saving: added to the wallet, category, item, entry and rate forms. If a disabled button drops the focus in Chrome or WebKit, the form keeps it on Save by the smallest means that works.
- Every error is cleared when a field changes: `clearErrors()` with no names, on the form's change and in each select's and date's change. Changed in the wallet, category, item, entry and rate forms; added to Forgive.
- A form that was opened has Cancel and Escape; a form that is the pane has neither. The rate form has Cancel only. No form changes.
- The parent closes an opened form after a save. Count and Rename profile stop closing themselves.
- `useForm` stays importable, and there is no form hook. The reset after a save stays in each form.
- The change form of a selection, the first start question and the delete-profile dialog keep `useState`.

### Lint

- `no-restricted-syntax`, as piece 1 used: `instanceof IntegrityError` and `instanceof NameTakenError` are refused in `src/features`, `src/app` and `src/routes`. The message names `attempt`, the form save helper and the edit-in-place helper.
- It is shown to the user before it is added, and lands in the commit of the last migration, with no disabled line.

### Documents

- `docs/architecture.md`: the three ways, `FieldError` and the `error` prop, and the form conventions.
- A skill "add a form", written with the `writing-for-agents` skill at the end of the piece. It names the reference files and pastes no code.
- No change to `CODING_STANDARDS.md` or `GLOSSARY.md`, and no ADR.

### Tabs

A failure message shows only in the tab that made the write. Another tab sees no change, since nothing was saved. Nothing new is stored.

## Testing Decisions

A good test here gives a form or a control a write that fails and checks what the user then reads and where the focus is. It does not check which helper was called.

- **Forms, as components.** The seam is the form rendered with a save that throws, as `wallet-pane.test.tsx` does today. Per form that changes: a taken name under Name with the typed text kept; a refusal above Save; the failure sentence; every refusal gone after one typed letter; Save disabled while the save's promise is open. For the rate form, the reason from `src/db` shows. For Forgive, the reason is under Category and Category is invalid.
- **The two helpers, as units**, beside them: each of the three kinds of error for the form helper, a refusal and a failure for the other.
- **Writes that move to `attempt`.** With the settings write made to fail, as `save-theme.test.ts` does: the message text in the undo store, and for the theme that the page changed back and a newer choice is not undone. The present theme tests are rewritten to this; the theme error test is deleted.
- **`src/db`, on real SQLite.** Saving a wallet with a taken name, and restoring a deleted one whose name is taken, throw `NameTakenError` with the sentence.
- **Primitives.** `FieldError` gets a story. The stories of `TextField`, `DateField`, `Select` and `Combobox` each get a refused state, on the desktop and the phone form where the primitive has both. `pnpm story:shot` pictures of the refused states are read in both themes, and of one form with a message above Save.
- **The focus after Save (story 19)** needs a real browser: a disabled button behaves otherwise in a test DOM. It is checked in Chrome and in WebKit, by a story's play test if the stories have them, otherwise in the one e2e flow below.
- **e2e.** `e2e` is searched for "The theme could not be saved", "The main currency could not be saved" and "is called" before the texts change. No new e2e flow, unless the focus check needs one.
- **Lint** is proved by `pnpm check` passing with no hit left, and once by hand: an `instanceof IntegrityError` typed into a feature fails with the message.
- Every test passes in both Bun and Vitest.

## Out of Scope

- **A form hook, and a lint rule on `useForm`.** Cut in the audit's decisions.
- **A lint rule on `text-danger`.** Amounts use the colour.
- **`Checkbox`, `Radio`, `EmptyState`, `Dialog`, `ListRow`, raw inputs.** Piece 3, or cut.
- **The wording of the present refusals**, also the lower-case fallbacks after "Not kept:". Entry 11 is not scheduled.
- **The submit button of the restore dialog's password form.** The audit lists it as not disabled while saving. It sits outside its form, in the dialog, and was not walked in the grilling.
- **The return shapes of the three edits in place.** Only their catch is shared.
- **Rename profile's `defaultValues`**: it is open for a moment and starts from the name it was opened with. Also the three `useState` forms.
- **A message for persistent storage.**
- **D1, D3, D5** (piece 0), **D7** (piece 3), **D2** (piece 4).

## Further Notes

- **Changelog.** This is a spec, so its tickets add no lines, and the changelog session comes after the last ticket. Candidate lines: a failed theme or main currency save is reported in the message at the bottom; settings that could not be saved now say so; Save is disabled while saving on the wallet, category, item, entry and rate forms; a refused value is announced by a screen reader; the rate form shows why a rate was refused; Forgive shows a missing category at the field.
- **Where this differs from the audit's words.** The audit says `instanceof` "only in `src/shared`". Two tests in `src/db` are right where they are, so the rule names the layers above `src/db`. The audit's entry 4 names the restore form under "not disabled"; see Out of Scope.
- **Every and no.** Before the tickets are saved, each criterion that says "every" or "no" is searched in the code as it is: every `instanceof IntegrityError` and `NameTakenError`, every `role="alert"` and `role="status"`, every `clearErrors(`, every submit button of a react-hook-form form.
- `/retro` runs after this piece, as the audit says.
