# 02: The form save helper, on the wallet form

**What to build:** The wallet form reports a failed save through one helper in `shared/form`, which the other forms then take. `src/db` gives the sentence for a taken wallet name. Save dims while saving. See "The three ways", "Refusals from `src/db`" and "Form conventions" in `../spec.md`.

**Blocked by:** 01

**Status:** resolved

## Acceptance criteria

- [x] **The helper** is in `shared/form`. Given a save that throws a `NameTakenError`, it sets the error's own text on the field `name`. For another `IntegrityError` it sets the text on the form. For anything else it logs the error and sets the failure sentence the form gave, followed by "Try again.", on the form. It tells the form whether the save went through. It has no option flags, and a unit test for each of the three errors and for a save that goes through.
- [x] **Taken name, on save.** With wallets "Cash" and "Card", type `Cash` in the Name of "Card" and press Enter. Under Name stands "Another wallet already has this name.", the cursor is in Name and `Cash` is still there. The sentence comes from `src/db`: saving a wallet with a taken name throws `NameTakenError` with it, tested on real SQLite. Today `src/db` throws `wallets already has "Cash" in name` and the form replaces it.
- [x] **Taken name, on undo.** Delete "Cash", add a new wallet "Cash", press Undo. The message says "Not undone. Another wallet already has this name." Restoring a wallet whose name is taken throws `NameTakenError` with the sentence, tested on real SQLite. The catch that rewords it in the wallets feature is deleted.
- [x] **Another refusal.** A save that `src/db` refuses because the wallet is archived shows "An archived wallet cannot be changed. Bring it back first." above Save, through `FieldError`: small, red, said at once.
- [x] **No reason.** A save that throws any other error shows "The wallet could not be saved. Try again." above Save.
- [x] **Clearing.** With a refusal under Name and one above Save, typing one letter in Name, in Opening balance, or choosing a Currency clears both. Today the one above Save stays until the next Save.
- [x] **Save while saving.** While the save's promise is open, Save and "Add wallet" are disabled, with their label unchanged.
- [x] **The focus.** In the built app, Tab to Save and press Enter: after the save the focus is on Save. This is one step in the present wallets e2e flow, and it passes in `pnpm e2e` and in `pnpm e2e:webkit`.
- [x] The wallet form and the wallets feature hold no `instanceof IntegrityError` and no `instanceof NameTakenError`.
- [x] The two e2e lines that wait for "Another wallet already has this name." pass unchanged. The tests pass in both `pnpm test` and `pnpm test:fast`.

## Notes

- The reset after a save stays in the form.
- If a disabled button drops the focus in either engine, keep it on Save by the smallest means that works, and say in the answer what that was: tickets 03 and 04 do the same.

## Answer

The helper is `saveForm(save, failure, setError)` in `src/shared/form/save-form.ts`; it returns whether the save went through.

A button that is `disabled` drops the focus to the page in Chrome and in WebKit. So `Button` has `busy`: `aria-disabled`, dimmed, and a press or Enter does nothing. Every form that saves through `saveForm` uses it, so "disabled" in the criteria means `busy`. Without it the new e2e step failed 5 of 5 times in Chrome and 1 of 5 in WebKit.

The last `instanceof` of the wallets feature was in Count and went with ticket 04.

The review found that a change of the stored row during a save (another tab) makes react-hook-form forget that it is submitting. `saveForm` now refuses a second save of the same form while the first runs. In that rare case Save looks enabled again, but a press does nothing.
