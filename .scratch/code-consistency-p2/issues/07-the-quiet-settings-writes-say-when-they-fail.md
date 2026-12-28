# 07: The quiet settings writes say when they fail

**What to build:** Five settings writes that show nothing when they fail (D6) report in the message at the bottom. See "What moves to `attempt`" in `../spec.md`.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Acceptance criteria

Each is checked with the settings write made to fail, asserting the text in the undo store.

- [ ] **Reminder days.** Type `14` in Reminder days and press Enter, or leave the field. The message says "Could not save the reminder.", and the field shows the saved number again. Ticking or clearing Off says the same.
- [ ] **Sidebar.** Fold or unfold the sidebar, by its button or its key. The message says "Could not fold the sidebar.", and the sidebar is as it was.
- [ ] **The add pane's date.** Press the next-day or the previous-day button, choose a day in the calendar, or step the day with the keys. The message says "Could not change the date.", and the date is as it was.
- [ ] **The wallet of the list.** Choose a wallet in the list header. The message says "Could not change the wallet.", once, though two settings are written.
- [ ] **The quick line.** Type a letter in the quick line. The message says "Could not keep the typed line.", and again on the next letter.
- [ ] **Wrapped where the write is made**, so that every caller reports alike: a search for the callers of these writes finds none that catches by itself and none left without the message.
- [ ] **Persistent storage.** When asking the browser throws, the error is logged, no message shows, and the Storage row reads "No, the browser may clear it" with "Ask again". Today the row would stay on "Checking…".
- [ ] **When the write goes through**, nothing new shows.
- [ ] The tests pass in both `pnpm test` and `pnpm test:fast`.

## Notes

- A message shows only in the tab that made the write.
