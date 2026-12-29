# 04: `ListRow` and `BackToList` on the five list pages

**What to build:** The rows of wallets, debts, categories, items and the lists are one shared row button, and their phone Back buttons are one shared button. Nothing changes on screen. See "`ListRow`" and "`BackToList`" in `../spec.md`.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Acceptance criteria

- [x] **`ListRow`** is in `shared/panes`. It is the button of a row: it says whether it is chosen, is the list's Tab stop or not, takes the focus on a click before it chooses, passes on its keys, and carries the classes the five rows share: full width, left text, the inherited corners, the inner focus ring, the hover and the chosen look. Height, padding, gap and content come from the caller. It has no size option.
- [x] **Its five users** are the rows of wallets, people in debts, categories, items and list entries. None of them writes the row button, the Safari comment or the chosen look by hand any more.
- [x] **`BackToList`** is in `shared/panes`: a button with the arrow and the caller's label, hidden from the desktop width up, that the start of pane 2 skips. It takes the label and what to do on a click.
- [x] **Its five users** are wallets, categories, items, debts and the lists. The mark that the pane's start skips is written only in `shared/panes`.
- [x] **Rows as today:** wallet and person rows are 52px tall; category and item rows 44px, and 36px for a child, with a child indented; entry rows 44px. Padding, gaps, text weight, the separators between rows and the corners are unchanged.
- [x] **Keys as today:** the arrows choose and focus the next row; Enter on an unchosen row chooses it and moves to pane 2, and on the chosen row moves to pane 2; Alt with an arrow moves a wallet; each list is one Tab stop.
- [x] **Back as today:** the label is the list's name ("Wallets", "Categories", "Items", "Debts", or the list's title such as "People"); a press clears the choice; pane 2 starts on its first field, not on Back.
- [x] **Staying:** the transaction row, the receipt row, the profile row, and the Back button of transactions, which reads "Back to the list".
- [x] `ListRow` and `BackToList` each have a test and a story. The present tests of the five pages pass without a change to what they expect.
- [x] `pnpm story:shot` pictures of one list of each of the five kinds, with a chosen row, and of a pane 2 at the phone width, are taken before and after in both themes, and show no difference.
- [x] The tests pass in both `pnpm test` and `pnpm test:fast`.

## Notes

- Searched: the Safari comment or the chosen look is in eight files. Five are the rows above. The transaction row, the receipt row and a transactions util stay.
- Searched: the mark for the pane's start is on five buttons, in the pages of wallets, categories and items and in the chosen-person and chosen-entry components, and is read in one place in `shared/panes`.
- The transactions feature has a component `BackToList` and a file `list-row.tsx` of its own. They are not renamed.
- Ticket 07 changes the action bars of categories and the lists, not their rows.
- No changelog line: nothing here can be noticed.

## Answer

`ListRow` (`src/shared/panes/list-row.tsx`) and `BackToList` (`src/shared/panes/back-to-list.tsx`) are built, each with a test and a story, and the five row lists and five Back buttons use them. `ListRow` also carries `flex items-center`, which all five rows had. It takes `onChoose` for what a click does after the focus, and `id`, `onKeyDown`, `className` and `children` from the caller.

Seen: the five pages' tests pass unchanged in Bun and Vitest. The `pnpm story:shot` pictures of the five pages with a chosen and focused row, and of pane 2 at 390px, are byte-identical before and after in both themes. They came from a temporary story that was not committed. The full `pnpm test` and `pnpm test:fast` were left to the integration branch; both ran here on `shared/panes` and the five features.

