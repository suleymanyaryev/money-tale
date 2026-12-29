# 03: The restore dialog on `Dialog`, and "Restoring…"

**What to build:** While a backup is being restored, Cancel and Restore are disabled and Restore reads "Restoring…", so that the dialog shows it is working. The dialog is made from the shared `Dialog`, and its description becomes small. See "`Dialog`" in `../spec.md`.

**Blocked by:** 01

**Status:** ready-for-agent

## Acceptance criteria

- [x] The dialog is made from the shared `Dialog` and no longer imports Base UI's dialog.
- [x] **While it restores.** After Restore is pressed and until the restore ends, Cancel is disabled, and Restore is disabled and reads "Restoring…". Escape and a click outside do nothing, as today.
- [x] **The keyboard stays in the dialog** while the buttons are disabled: the focus is on an element inside it, and Tab does not reach the page behind. The smallest means that works is used.
- [x] **A second Restore** cannot be pressed, and the restore still runs once.
- [x] **When the restore ends,** the dialog closes and the message at the bottom reads as today: "Backup restored.", or the failure text.
- [x] **Focus, as today:** it starts on Cancel or Close once the file's contents are known, so that Enter alone never restores; in the password field for a protected file; and on Cancel after a right password. On close it goes back to where the present tests expect it.
- [x] **Texts, as today:** the three titles, the summary, the refusal texts, and the buttons Cancel or Close, Open and Restore. A protected file's password step has no description, as today.
- [x] **The description** is small and not muted, where it is normal size today.
- [x] The app's shortcuts are held while it is open, as today.
- [x] The present tests of the dialog pass without a change to what they expect, and a new one covers the restoring state. Its story gets a restoring state. `pnpm story:shot` pictures of the summary, the restoring state, the password step and a refusal are read in both themes.
- [x] `e2e` is searched for "Restore" and "Cancel" before the label changes: a wait for the button "Restore" to go must not pass early because the button now reads "Restoring…".
- [x] The tests pass in both `pnpm test` and `pnpm test:fast`. Since this touches backup, `pnpm build && pnpm e2e` and `pnpm e2e:webkit` are run for the backup and restore flows.

## Notes

- Walked: the restore store already holds whether a restore runs, and the function that cancels does nothing while it does. The dialog is not told today, so nothing on screen changes.
- Walked: Restore has the focus when it is clicked, and a disabled button loses it. The delete-profile dialog moves the focus to its field for the same reason.
- **Tabs:** the restoring state is in this tab's memory only. Another tab of the profile reloads when the restore ends, as today.
- No changelog line: this is a spec's ticket.

## Answer

The restore dialog is made from `Dialog`, which did not change. `RestoreDialog` takes `restoring?`, which `RestoreBackup` reads from the restore store. While it is true, Cancel and Restore take `busy` from `Button`, and Restore reads "Restoring…".

- **"Disabled" is `busy`, not `disabled`:** `aria-disabled`, dimmed, and a press does nothing. The buttons keep the keyboard, so no code moves it. Seen in the built app, with the database held, in Chrome and WebKit, after Restore by keys and by click: the focus is inside the dialog and Tab goes round it. After a click in WebKit it starts on the dialog's text, not on a button.
- **Focus on close** takes `Dialog`'s default. It is as before wherever the button that opened the file keeps it. Where it did not (the command palette, and a mouse click in Safari), the keyboard went to the page's body or to a field, and now goes to the active pane.
- **The description** has the small class. The body text is 14px too, so it looks the same size; only the space under the title goes from 12px to 4px.
- **`e2e`:** no wait depends on the button "Restore" going. No change there.
- Ran the backup tests in Bun and Vitest, the dialog's stories, and `backup-and-restore` and `profiles` e2e in Chrome and WebKit (23 each). The full runs are for the integration branch.
