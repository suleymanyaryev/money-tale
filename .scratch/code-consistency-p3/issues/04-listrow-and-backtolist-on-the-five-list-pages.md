# 04: `ListRow` and `BackToList` on the five list pages

**What to build:** The rows of wallets, debts, categories, items and the lists are one shared row button, and their phone Back buttons are one shared button. Nothing changes on screen. See "`ListRow`" and "`BackToList`" in `../spec.md`.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Acceptance criteria

- [ ] **`ListRow`** is in `shared/panes`. It is the button of a row: it says whether it is chosen, is the list's Tab stop or not, takes the focus on a click before it chooses, passes on its keys, and carries the classes the five rows share: full width, left text, the inherited corners, the inner focus ring, the hover and the chosen look. Height, padding, gap and content come from the caller. It has no size option.
- [ ] **Its five users** are the rows of wallets, people in debts, categories, items and list entries. None of them writes the row button, the Safari comment or the chosen look by hand any more.
- [ ] **`BackToList`** is in `shared/panes`: a button with the arrow and the caller's label, hidden from the desktop width up, that the start of pane 2 skips. It takes the label and what to do on a click.
- [ ] **Its five users** are wallets, categories, items, debts and the lists. The mark that the pane's start skips is written only in `shared/panes`.
- [ ] **Rows as today:** wallet and person rows are 52px tall; category and item rows 44px, and 36px for a child, with a child indented; entry rows 44px. Padding, gaps, text weight, the separators between rows and the corners are unchanged.
- [ ] **Keys as today:** the arrows choose and focus the next row; Enter on an unchosen row chooses it and moves to pane 2, and on the chosen row moves to pane 2; Alt with an arrow moves a wallet; each list is one Tab stop.
- [ ] **Back as today:** the label is the list's name ("Wallets", "Categories", "Items", "Debts", or the list's title such as "People"); a press clears the choice; pane 2 starts on its first field, not on Back.
- [ ] **Staying:** the transaction row, the receipt row, the profile row, and the Back button of transactions, which reads "Back to the list".
- [ ] `ListRow` and `BackToList` each have a test and a story. The present tests of the five pages pass without a change to what they expect.
- [ ] `pnpm story:shot` pictures of one list of each of the five kinds, with a chosen row, and of a pane 2 at the phone width, are taken before and after in both themes, and show no difference.
- [ ] The tests pass in both `pnpm test` and `pnpm test:fast`.

## Notes

- Searched: the Safari comment or the chosen look is in eight files. Five are the rows above. The transaction row, the receipt row and a transactions util stay.
- Searched: the mark for the pane's start is on five buttons, in the pages of wallets, categories and items and in the chosen-person and chosen-entry components, and is read in one place in `shared/panes`.
- The transactions feature has a component `BackToList` and a file `list-row.tsx` of its own. They are not renamed.
- Ticket 07 changes the action bars of categories and the lists, not their rows.
- No changelog line: nothing here can be noticed.
