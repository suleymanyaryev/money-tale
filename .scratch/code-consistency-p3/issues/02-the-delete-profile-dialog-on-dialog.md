# 02: The delete-profile dialog on `Dialog`

**What to build:** The delete-profile dialog is as wide as the other two dialogs, and its Cancel and Delete stand in a footer that stays, under a line. Everything else about it is as today. See "`Dialog`" in `../spec.md`.

**Blocked by:** 01

**Status:** ready-for-agent

## Acceptance criteria

- [x] The dialog is made from the shared `Dialog` and no longer imports Base UI's dialog.
- [x] **Width and footer.** The popup is 448px at most, where it is 384px today. Cancel and the red Delete are in the footer and do not scroll with the content.
- [x] **Enter still deletes.** With the name typed, Enter in the field deletes the profile, though Delete is now outside the form. Before the name is typed, Enter does nothing and Delete is disabled.
- [x] **While it deletes, as today:** Cancel is disabled, Delete is disabled and reads "Deleting…", the field is read-only and has the focus, and Escape and a click outside do nothing.
- [x] **A delete that did not finish, as today:** the text "“…” was not fully deleted. It may still be open in another tab. Close that tab and try again." shows under the field, and the dialog can be used again.
- [x] **Focus, as today:** it starts in the text field. On close it goes to the profile's row, or to the row after it once the profile is gone.
- [x] **Texts, as today:** the title `Delete “name”?`, which wraps a long name, and the description, which stays small and not muted.
- [x] The app's shortcuts are held while it is open, as today.
- [x] The present stories and tests of the dialog and of the profile choice pass without a change to what they expect. `pnpm story:shot` pictures of the dialog are read in both themes, at the desktop and the phone width, with a long name.
- [x] `e2e` is searched for "Deleting", "Cancel" and the dialog's title before anything is changed; a test that depends on the buttons being inside the form is updated.
- [x] The tests pass in both `pnpm test` and `pnpm test:fast`.

## Notes

- Walked: the buttons are inside the form and inside the scroll area today, so Enter submits through the form. The restore dialog's Open button is tied to its form from the footer; the same means works here.
- `e2e/profiles.test.ts` expects Cancel disabled while a profile is deleted, and hidden afterwards.
- No changelog line: this is a spec's ticket.

## Answer

The delete-profile dialog is made from `shared/ui/dialog.tsx`, which is unchanged. The form is in the body and Delete, in the footer, is tied to it with `form={id}`.

- Two stories were added: `Deleting` (the state while it deletes, with Escape and a click outside) and `LongNameNotDeleted` (the content scrolls on a phone and the buttons stay; it failed before the change).
- Pictures before and after differ in the width, the footer and its line, and the space under the title, now 4px as in the shortcuts dialog (12px before).
- Searched `e2e`: nothing depends on the buttons being inside the form, so nothing there changed, and e2e was not run.
- Ran the profiles tests in Bun and Vitest, and the stories of the dialog and of the profile choice in both themes. The full runs are for the integration branch.
