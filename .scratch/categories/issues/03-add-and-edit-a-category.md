# 03: Add and edit a category

**What to build:** I start a new category with `n` or the "New" button and give it a name, an icon and, for a top-level one, a kind and a colour, or I put it under a parent, which gives the kind and the colour. I change the name, the icon and the colour of an existing category in the same form and save it. A used or empty name is refused beside the field with the reason.

Spec: `../spec.md` (Screen, Database functions: Save, Keyboard).

**Blocked by:** 01 (Page-bound shortcuts and a scoped name check), 02 (The starting list on the Categories page)

**Status:** ready-for-agent

- [ ] `n` and "New" start a category under the chosen category's group: the chosen one if top-level, else its parent; with nothing chosen, a top-level category of the open tab's kind
- [ ] `n` works while a tab has the focus, and starts a new wallet on the Wallets page as before
- [ ] The form has name, parent ("None (top level)" and the active parents, grouped by kind for a new category), kind and colour for a top-level category only, and the icon picker with its search field; a child shows one line saying both come from its parent
- [ ] The icon and colour pickers are radio groups with a name for each choice, usable by keyboard, with stories
- [ ] An icon and a colour are chosen already, so a name is enough
- [ ] The database code trims the name and refuses an empty one, and one used under the same parent or among top-level categories of the same kind, ignoring case in every alphabet; an archived category counts as using its name and the message says so
- [ ] A child always gets its parent's kind and no colour of its own; the parent must exist, be top-level and be active
- [ ] Enter saves; after saving, the saved category is chosen and its tab is open
- [ ] A change made in another tab shows here, and untouched fields follow it
- [ ] Tests on real SQLite cover every refusal and the same name under two parents and for two kinds; pure tests cover the form check and the icon search; a page test covers where errors appear and the tab following a saved category
- [ ] The category pane has stories: new, parent with children, child, refused name
