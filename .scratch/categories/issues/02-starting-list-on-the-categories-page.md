# 02: The starting list on the Categories page

**What to build:** When I open the app, the starting list of categories is there, each with an icon and each top-level one with a colour that its children share. A new Categories section, on the key `c` between Wallets and Settings, shows them as variant A of the prototype: the tree on the left, Expense and Income tabs above it, the pane on the right. Rows can be chosen and looked at; nothing can be changed yet. This works for a new database and for one from milestone 2.

Spec: `../spec.md` (Screen, Table, Starting list, Icons and colours, Where the code lives). The look is variant A on the branch `prototype/categories`; its code is not to be copied.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] The `categories` table exists exactly as in the data model
- [ ] Migration 2 creates the starting list of the spec, with its icons and colours: once for a new database and once for one from milestone 2, never again, also after a category was deleted
- [ ] The icon set (about 80 icons with search words, bundled for offline use) and the eleven colour names, each with a light and a dark value, live in the shared layer
- [ ] One shared component draws a category icon on its colour, with a contrast of at least 3:1 in both themes, and has stories for every colour
- [ ] The Categories section is in the sidebar, the phone tabs and the palette, on `c`
- [ ] The Expense and Income tabs show the tree of their kind; Expense is open first; they are one Tab stop and Left and Right change them; changing the tab clears the chosen category
- [ ] Each parent is followed by its children, both sorted by name without regard to case, also in Turkmen and Russian; children show their parent's colour
- [ ] Up and Down choose the row above or below in the open tab, across parents and children
- [ ] The folded "Archived" section shows the archived categories of the tab and their count, and is hidden when there are none
- [ ] Choosing a row shows it in the pane; with nothing chosen the pane says how to begin; on a phone one pane shows at a time, with a button back
- [ ] A page with no categories in the tab says so and how to add one
- [ ] Tests on real SQLite cover the migration; pure tests cover the tree (order, case, alphabets, colour from the parent); a page test covers the tabs and the arrow keys
