# Navigation keys sit behind a prefix

Opening a **Page**, moving to a **Pane**, and new, delete and undo are done with the **Prefix** `Ctrl+B` followed by one key, as in tmux. A key pressed alone only moves inside the active pane or starts an edit: it never changes data, never opens a page, and moves between panes in these cases only: Enter on a list row, `h` in the transaction details, Esc in the pane of a **Selection**, and Enter or Esc in the advanced search. Tab stays inside the active pane. The app was first built with single keys (`t` for Transactions, `n` for new, `d` for delete), and that failed twice over: a stray key press left the page or deleted a row, and the same keys did nothing in a text field, which is where the keyboard is most of the time.

## Considered Options

- Single keys, as first built. Dropped for the two reasons above.
- A sequence such as `g` then `t`. Rejected: it is still a plain letter, so it cannot work while typing.
- Alt with a letter. Rejected for navigation: on a Mac, Alt with a letter types a character, and it gives no moment to show the hints. Kept only for the few actions repeated many times while typing.
- Cmd or Ctrl with a letter. Rejected: the browser owns most of them.
- `d` twice to delete, as in vim. Rejected: ordinary words such as "add" still delete.

## Consequences

- Every later feature picks its keys under this rule. A feature-scope line that says "with one key" means a key inside an edit, or a prefix key.
- Tab does not walk the whole page, which breaks what a screen reader user expects. That is accepted: the app has one user, who does not use one.
- The main navigation, the undo message and the update message cannot be reached by Tab. They are reached by the prefix, the command palette or the mouse.
- On Windows and Linux the browser keeps `Ctrl+T`, `Ctrl+W` and `Ctrl+N`, so there Ctrl has to be released before the second key.
