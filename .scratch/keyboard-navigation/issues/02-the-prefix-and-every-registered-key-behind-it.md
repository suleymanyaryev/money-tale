# 02: The prefix, and every registered key behind it

**What to build:** `Ctrl+B` arms the app and the next key is read as a navigation key. `prefix t`, `w`, `c`, `i`, `l` and `s` open the six **Pages**; `prefix n` starts a new transaction, wallet or category on its page; `prefix p`, `e`, `g` and `o` open the four lists on the Lists page. A plain letter no longer opens or starts anything. The **Prefix** works while I type in a field and in the Russian layout. The letters beside the page links show only while armed, and a permanent `⌃B` hint sits beside the `⌘K` one. The command palette and Settings list each shortcut with its prefix. The keys inside the panes (`j`, `k`, `d`, `u` and the rest) are not touched here.

Spec: `../spec.md` (The prefix and its keys; user stories 1 to 19, 40, 41, 66, 69, 71; Testing Decisions 1).

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] `Ctrl+B` (the Ctrl key on every platform) arms; the next key runs its command and disarms; there is no timeout
- [x] Esc, a second `Ctrl+B`, a key with no meaning and the window losing focus disarm; while armed every key is taken and none reaches the page or types a letter
- [x] Shift, Ctrl, Alt and Cmd pressed alone leave the app armed; repeated events of a held key are ignored
- [x] The second key counts with or without Ctrl held, and letters are matched by key position in a non-Latin layout, as is the `b` of the prefix
- [x] The prefix works from inside a text field, a select and a cell being edited, and nothing is typed
- [x] The prefix does nothing while the palette is open; `Cmd+K` while armed disarms and opens the palette
- [x] A shortcut is a prefix key, a `mod+` key or an `alt+` key; a plain key can no longer be registered, and no command has one
- [x] `prefix t w c i l s` open the pages; `prefix n` works on Transactions, Wallets and Categories only; `prefix p e g o` work on the Lists page only
- [x] "Add transactions" from the palette still works on any page and lands in the quick line
- [x] The direct shortcuts (`Cmd+K`, the `Alt+` keys of the add pane, `Alt+↑` and `Alt+↓` on Wallets) work as before
- [x] The page letters in the navigation show only while armed; a permanent `⌃B` hint is beside the `⌘K` one
- [x] The key label of a prefix key reads as the prefix and the key, in the palette and in Settings
- [x] The code that made panes swallow plain letters to hide them from the page shortcuts is removed where it only served that
- [x] Listener tests cover the list in the spec's Testing Decisions 1; the page tests and end-to-end tests that pressed a plain page key, `n` or a Lists tab key press the prefix first
- [x] The key label has a story for a prefix key

## Comments

- The prefix and every armed key are handled in the capture phase of the window listener, so no pane or field sees them; the `mod+` and `alt+` shortcuts stay in the bubble phase as before.
- Labels read `⌃B T` on Apple devices and `Ctrl+B T` elsewhere. The permanent hint is a "Go by key ⌃B" row above Commands in the sidebar; its final look is left to ticket 01.
- The `N` beside the Add (Transactions) and New (Wallets, Categories) buttons now reads as `prefix n` and shows only while armed, as the spec's "Hints and texts" says, so it does not name a key that no longer works.
- Removed: the `ignore` action of the batch grid and the details, and the `stopPropagation` of the list, the grid and the details. Their `preventDefault` stays. The cell editor still stops typed keys from reaching the grid.
- The pane keys `j`, `k`, `h`, `d`, `u` and `n` in the details are left as they are, for ticket 04. The Settings line about the prefix is left for ticket 07.
