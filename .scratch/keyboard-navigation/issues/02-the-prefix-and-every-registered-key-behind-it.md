# 02: The prefix, and every registered key behind it

**What to build:** `Ctrl+B` arms the app and the next key is read as a navigation key. `prefix t`, `w`, `c`, `i`, `l` and `s` open the six **Pages**; `prefix n` starts a new transaction, wallet or category on its page; `prefix p`, `e`, `g` and `o` open the four lists on the Lists page. A plain letter no longer opens or starts anything. The **Prefix** works while I type in a field and in the Russian layout. The letters beside the page links show only while armed, and a permanent `⌃B` hint sits beside the `⌘K` one. The command palette and Settings list each shortcut with its prefix. The keys inside the panes (`j`, `k`, `d`, `u` and the rest) are not touched here.

Spec: `../spec.md` (The prefix and its keys; user stories 1 to 19, 40, 41, 66, 69, 71; Testing Decisions 1).

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] `Ctrl+B` (the Ctrl key on every platform) arms; the next key runs its command and disarms; there is no timeout
- [ ] Esc, a second `Ctrl+B`, a key with no meaning and the window losing focus disarm; while armed every key is taken and none reaches the page or types a letter
- [ ] Shift, Ctrl, Alt and Cmd pressed alone leave the app armed; repeated events of a held key are ignored
- [ ] The second key counts with or without Ctrl held, and letters are matched by key position in a non-Latin layout, as is the `b` of the prefix
- [ ] The prefix works from inside a text field, a select and a cell being edited, and nothing is typed
- [ ] The prefix does nothing while the palette is open; `Cmd+K` while armed disarms and opens the palette
- [ ] A shortcut is a prefix key, a `mod+` key or an `alt+` key; a plain key can no longer be registered, and no command has one
- [ ] `prefix t w c i l s` open the pages; `prefix n` works on Transactions, Wallets and Categories only; `prefix p e g o` work on the Lists page only
- [ ] "Add transactions" from the palette still works on any page and lands in the quick line
- [ ] The direct shortcuts (`Cmd+K`, the `Alt+` keys of the add pane, `Alt+↑` and `Alt+↓` on Wallets) work as before
- [ ] The page letters in the navigation show only while armed; a permanent `⌃B` hint is beside the `⌘K` one
- [ ] The key label of a prefix key reads as the prefix and the key, in the palette and in Settings
- [ ] The code that made panes swallow plain letters to hide them from the page shortcuts is removed where it only served that
- [ ] Listener tests cover the list in the spec's Testing Decisions 1; the page tests and end-to-end tests that pressed a plain page key, `n` or a Lists tab key press the prefix first
- [ ] The key label has a story for a prefix key
