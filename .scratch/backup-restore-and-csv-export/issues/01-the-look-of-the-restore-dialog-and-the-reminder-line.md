# 01: The look of the restore dialog and the reminder line

**What to build:** the two pieces of this milestone that are new to the app, as real components on made-up data, so that the user can look at them and choose before anything is wired to the database. The restore dialog shows the summary of a file, or why a file is refused. The reminder line says how old the last backup is and offers "Back up now".

Spec: `../spec.md` (Restoring; The reminder and the offer, "Where they show"; Settings page; user stories 11, 12, 19 to 21, 23, 25, 43).

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] The restore dialog is a component that takes a summary or a refusal: the time the file was made, the number of transactions, the wallets with their balances, the date of the last transaction, and Cancel and Restore
- [x] Its three refusals read plainly: not a Money Tale backup, damaged, and "update the app first"
- [x] The dialog is used by keyboard alone: it takes the keyboard when it opens, Esc cancels, and the keyboard returns to where it was
- [x] The reminder line is a component that takes the age of the last backup, with a "Back up now" button and no dismiss button
- [x] Stories: the dialog with a summary (few wallets, many wallets, no transactions) and with each refusal; the reminder line. All pass in light and dark and at phone width
- [x] Screenshots of the running app with the reminder line in two or three places of the shell (for example the foot of the sidebar, a strip over the page, over the phone navigation), at laptop and phone width, are shown to the user
- [x] **By the user:** the look of the dialog is accepted and one place for the reminder is chosen. The choice is written under `## Comments` here and into the spec

## Comments

- 2026-12-23, the user: the look of the restore dialog is accepted as built, and the reminder is a strip over the page, the same at laptop and phone width.
