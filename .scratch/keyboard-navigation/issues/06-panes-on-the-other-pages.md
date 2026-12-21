# 06: Panes on the other pages

**What to build:** Wallets, Categories, Items and each of the four lists get two numbered **Panes**: 1 the list with what stands above it, 2 the form of the chosen row with its actions. `prefix 1` and `prefix 2` move between them, and so do `prefix Tab` and `prefix Shift+Tab`. With no row chosen, pane 2 shows its number dimmed and the key does nothing. Enter on a row moves into its form. Settings is one pane with no number, and Tab walks the whole page. Opening any of these pages by its prefix key puts the keyboard in pane 1.

Spec: `../spec.md` (Panes, the pane map; user stories 15, 16, 26 to 28, 41, 50, 64, 70; Testing Decisions 2).

**Blocked by:** 03 (Panes on Transactions)

**Status:** ready-for-agent

- [ ] Wallets, Categories, Items and each list: `prefix 1` moves to the chosen or first row, `prefix 2` to the form of the chosen row, at the place it was left or its first field
- [ ] With nothing chosen, pane 2 shows its badge dimmed while armed, `prefix 2` does nothing, and `prefix Tab` skips it
- [ ] Enter on a row moves into its form; the arrows work as before
- [ ] `prefix n` on Wallets and Categories opens the form for a new one with the keyboard in it
- [ ] When the form closes or its row is deleted, pane 1 takes the keyboard; after a save that leaves the form open, the keyboard stays in it
- [ ] The tab row of the Lists page is in no pane; `prefix p e g o` still open the lists
- [ ] Settings is one pane with no badge
- [ ] Opening each page by its prefix key puts the keyboard in pane 1, and so does the key of the page that is already open
- [ ] The texts of the empty right-hand panes on Wallets and Categories name the prefix key
- [ ] The key labels beside the New buttons show only while armed
- [ ] A page test on each page covers `prefix 1` and `2`, the dimmed pane, and Enter into the form
