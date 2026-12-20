# Categories

Status: ready-for-agent

Milestone: `docs/milestones/03-categories.md`. Product rules: the Categories section of `docs/planning/feature-scope.md`. Table: `docs/planning/data-model.md`. Words in **bold** are defined in `GLOSSARY.md`.

## Problem Statement

Soon I will record what I spend and earn, and every transaction needs a **Category**. Money Tale has none yet. I do not want to build a list of forty categories by hand before I can record my first taxi.

A ready list is never quite mine either. I need to rename what is called differently in my head, join two categories that mean the same, hide the ones I do not use, and add what is missing, without breaking the order of the list or mixing money out with money in.

## Solution

When I open the app, a full list of categories is already there: groups such as Food, Home and Bills with their children, and the income categories. Each has an icon, and each group has a colour that its children share.

A new Categories page shows the tree in two tabs, Expense and Income, sorted by name. I choose a category and change its name, icon, colour or parent beside the list. I can add, merge, archive, bring back and delete. The app refuses what would break the tree and says why. A merge, an archive and a delete can be undone right after.

Everything works by keyboard and with no connection.

## User Stories

Starting list

1. As the user, I want a ready list of categories on the first day, so that I can start recording without setting anything up.
2. As the user, I want every category in it to have a fitting icon, so that I recognise it at a glance.
3. As the user, I want every top-level category in it to have its own colour, so that groups are easy to tell apart.
4. As the user, I want to change or remove anything in the starting list, so that the list becomes mine.
5. As the user who already used the app before this update, I want to get the starting list too and keep my wallets and rates, so that the update loses nothing.
6. As the user, I want a starting category I deleted to stay deleted, so that the app does not undo my choices at the next start.
7. As the user with two tabs open, I want the list to be created only once, so that there are no doubles.

Seeing the tree

8. As the user, I want to open the categories page with one key, so that I get there quickly.
9. As the user, I want expense and income categories in two tabs, so that I never mix up money out and money in and each list stays short.
10. As the user, I want to see children under their parent, so that I understand the groups.
11. As the user, I want the categories sorted by name at each level, so that I can find one.
12. As the user, I want the names sorted correctly in Turkmen and Russian, and without regard to case, so that the order is what I expect.
13. As the user, I want each row to show the icon in the group's colour, so that I recognise it without reading.
14. As the user, I want to move through the tree with the arrow keys, so that I do not need the mouse.
15. As the user with two tabs open, I want a change in one to show in the other, so that both are right.
16. As the user, I want a clear message and a way to begin when I have removed every category, so that the empty page is not a dead end.

Adding

17. As the user, I want to start a new category with one key, so that adding is quick.
18. As the user, I want to choose a parent for a new category, so that it lands in the right group.
19. As the user, I want to make a new top-level category and choose whether it is expense or income, so that I can start a new group.
20. As the user, I want the parent to decide the **Category kind** of a child, so that I cannot choose a wrong one.
21. As the user, I want a new category to start under the group I was looking at, so that the common case is quick.
22. As the user, I want an icon and a colour to be chosen already, so that a name is all I must type.

Name, icon and colour

23. As the user, I want to rename a category at any time, so that its name stays right.
24. As the user, I want an empty name to be refused with a reason, so that no category is blank.
25. As the user, I want a name already used under the same parent to be refused, so that I never have two of the same.
26. As the user, I want the same for top-level categories of the same kind, so that groups are unique too.
27. As the user, I want names compared without regard to case, also in Turkmen and Russian, so that "Такси" and "такси" are one name.
28. As the user, I want to use the same name under two different parents, so that "Other" can exist in two groups.
29. As the user, I want to be told when the name is used by an archived category, so that I understand why it is refused.
30. As the user, I want to pick an icon from a set by looking or by typing a word, so that I find a fitting one fast.
31. As the user, I want to pick a colour for a top-level category, so that the group stands out.
32. As the user, I want children to take the colour of their parent at once, so that a group always looks like one.
33. As the user, I want to be told that a child's colour comes from its parent, so that I do not search for the field.
34. As the user, I want every colour to be readable in light and dark, so that no icon disappears.

Moving and the kind

35. As the user, I want to move a child to another parent of the same kind, so that I can rearrange groups.
36. As the user, I want to make a child top-level, so that it can become a group of its own.
37. As the user, I want to put a childless top-level category under a parent, so that I can tidy up.
38. As the user, I want only allowed parents to be offered, so that I do not try what is refused.
39. As the user, I want an expense category never to go under an income category, so that the direction of money stays right.
40. As the user, I want a category with children never to become a child, with the reason, so that the tree keeps two levels.
41. As the user, I want to change the kind of a top-level category while it has no transactions, so that a wrong choice can be fixed.
42. As the user, I want its children to change kind with it, so that the group stays whole.

Merging

43. As the user, I want to merge one category into another of the same kind, so that two that mean the same become one.
44. As the user, I want to see clearly which one is kept and which one goes away, so that I do not lose the wrong one.
45. As the user, I want only categories of the same kind to be offered, so that a wrong merge cannot happen.
46. As the user, I want to undo a merge right after it, so that a mistake costs nothing.

Archiving and deleting

47. As the user, I want to archive a category I no longer use, so that it leaves my list and keeps its history.
48. As the user, I want archiving a parent to archive its children, so that no child is left without its group.
49. As the user, I want to find archived categories in a folded section, so that they are out of the way but not lost.
50. As the user, I want to bring an archived category back, so that I can use it again.
51. As the user, I want to bring an archived group back with its children, so that I do not do it one by one.
52. As the user, I want undoing an archive to bring back only what that archive hid, so that everything is exactly as before.
53. As the user, I want to delete a category I do not need, so that it does not stay forever.
54. As the user, I want deleting a category with children to be refused with the reason, so that children are never lost.
55. As the user, I want to undo a delete right after it, so that a wrong key costs nothing.
56. As the user, I want no confirm dialog, so that nothing slows me down.

Everywhere

57. As the user, I want all of this to work with the network off, so that I can do it anywhere.
58. As the user, I want every action to work by keyboard and to be listed in the command palette, so that I can learn it.
59. As the user, I want the page readable on my phone, so that I can look something up.
60. As the user, I want it to look right in light and dark, so that my eyes do not tire.
61. As the user of a screen reader, I want each icon and colour choice to have a name, so that I can pick one without seeing it.

## Implementation Decisions

### Screen

One new section, Categories, with the shortcut `c`, between Wallets and Settings. The look was chosen from a prototype with three variants, on the branch `prototype/categories`: run the dev server and open `/prototype-categories?variant=A`. The choice, made by the user on 2026-12-21: variant A (list and pane, like the Wallets page) with Expense and Income tabs. The prototype shows the layout only. Its code is not to be copied; it has no tests or storage, and its rules are rough.

- **Left:** the title, a "New" button with the shortcut `n`, the tabs Expense and Income, then the tree of the open tab. A parent row is followed by its children, indented. The tree is always open; there is no folding. Below it is the folded "Archived" section with the archived categories of this tab and their count.
- **Tabs.** Expense is open at first. They are one Tab stop, and Left and Right change between them. `n` works while a tab has the focus. Changing the tab clears the chosen category. When a saved category is of the other kind, its tab opens, so the category stays in sight.
- **Right:** the form of the chosen category: name, parent, kind, colour, icon, and a Save button. Below it are Merge, Archive and Delete.
  - The parent field offers "None (top level)" and the active top-level categories of the same kind, never the category itself. For a category with children it is disabled, with the reason beside it. Moving a category is changing this field and saving; there is no separate move action.
  - For a new category the parent field offers the parents of both kinds, grouped by kind.
  - Kind and colour show only for a top-level category. For a child, one line says that both come from its parent.
  - The icon field is a set of radio buttons with a search field that filters by name and by a few words per icon.
  - Merge opens a select in the pane, "Merge into", with the active categories of the same kind and a button that names the kept one.
- A new category starts under the chosen category's group: the chosen one if it is top-level, otherwise its parent. With nothing chosen it is a top-level category of the open tab's kind.
- An archived category shows only its name and "Bring back", as an archived wallet does.
- On a phone one pane shows at a time, with a button back to the list.

### Table

- One new local-only table, `categories`, with exactly the columns of the data model. It is added to the released list in the schema test when this ships.
- A child stores the kind of its parent and an empty colour. The colour a child is shown with is read from its parent.
- No **Built-in category** is created here. Milestones 8 and 9 add those rows, and the page's query will then have to leave them out.

### Starting list

- It is created by a new migration, version 2. Migrations run in one write transaction for a new database and for one from milestone 2, so both get the list exactly once, two tabs cannot both create it, and a deleted category never returns. This change needs a migration although no stored row changes.
- The list is part of a released migration once shipped. It is then never edited.
- Ids are random, as the data model says.
- The groups and names are those of the feature scope. Income is read as a group: one top-level category "Income" with the income categories under it. Documents and Other expense are top-level categories with no children.

Proposed icons (Lucide names) and colours:

| Top level | Colour | Icon | Children with their icons |
|---|---|---|---|
| Food | green | `utensils` | Fruits & veggies `apple`; Dairy & eggs `milk`; Meat, poultry & fish `beef`; Bread `croissant`; Water `droplets`; Other food `shopping-basket`; Snacks & drinks `cookie`; Takeaway `shopping-bag`; Restaurants & cafe `coffee` |
| Home | amber | `house` | Cleaning & hygiene `spray-can`; Household goods `lamp`; Furniture `sofa`; Appliances `washing-machine`; Repairs `hammer`; Services `wrench` |
| Bills | blue | `receipt-text` | Electricity `zap`; Water bill `droplet`; TV `tv`; Internet `wifi`; Phone `smartphone`; Subscriptions `repeat` |
| Transport | indigo | `bus` | Taxi `car-taxi-front`; Tickets `ticket` |
| Personal | purple | `user` | Clothing `shirt`; Barbershop `scissors`; Personal care `sparkles` |
| Health | red | `heart-pulse` | Pharmacy `pill`; Doctor & tests `stethoscope` |
| Family | pink | `users` | Baby `baby`; Family support `hand-heart` |
| Giving | orange | `heart-handshake` | Gifts `gift`; Charity `hand-coins` |
| Documents | slate | `file-text` | |
| Other expense | brown | `circle-ellipsis` | |
| Income | teal | `wallet` | Salary `banknote`; Project `briefcase-business`; Service fees `handshake`; Selling `tag`; Gifts received `package-open`; From family `users`; Cashback & interest `percent`; Other income `coins` |

### Icons and colours

- Both are stored as names. A name that has been released is never removed from the set, because stored categories use it.
- The icon set is a fixed list of about 80 icons from the library the app already uses, imported one by one so that they are in the bundle and work offline. Each has a readable name and a few search words.
- The colours are the eleven names in the table above. Each is a token with a value for light and for dark, added to the brand tokens. The icon on its colour has a contrast of at least 3:1 in both themes.
- The category icon (the symbol on its colour) is drawn by one component. Milestone 4 needs it in the transaction list, so it knows nothing about the categories page. Icons and colours sit in the shared layer, under a topic of their own.

### Database functions

One module for the entity. Each function checks its rules inside the same write transaction as the write, with the existing integrity error. The page offers only what is allowed, but the rules live here.

- **Query.** One query gives every category. Building the tree, sorting it by name and giving children their parent's colour is a pure function in the feature.
- **Save** adds or changes a category.
  - It refuses an empty name, and a name used in the same place. Names are trimmed. Archived categories count as using their name.
  - "The same place" is the same parent, or the top level of the same kind. The existing uniqueness check looks at a whole table, so it gains a way to look only at some rows. Case is ignored in every alphabet, as today.
  - The parent must exist, be top-level, be active and be of the same kind. A category with children, archived ones included, cannot get a parent. A category cannot be its own parent.
  - A child takes its kind from its parent on adding, whatever was passed in. An existing child cannot change its kind.
  - Changing the kind of a top-level category changes its children too. The check "has no transactions", for it and its children, arrives in milestone 4.
  - A category that becomes a child loses its colour. One that becomes top-level starts with the colour its old parent had, unless the user picked another in the same save.
  - An archived category cannot be changed until it is brought back.
- **Merge** takes the category to remove and the one to keep.
  - Both must exist, be active, differ, and have the same kind. They may be on different levels.
  - A category with children, archived ones included, cannot be merged into another. The message says to move or merge its children first.
  - The kept category does not change. The other row is deleted and returned, so that it can be put back. Milestone 4 adds moving the transactions, and moving them back on undo.
- **Archive** archives the category and its active children, and returns the ids it changed. Undo brings back exactly those.
- **Bring back** on a top-level category brings back all its children too. A child whose parent is archived cannot be brought back alone; the message names the parent.
- **Delete** refuses a category with children, archived ones included, and returns the row. The check "has no transactions" arrives in milestone 4.
- **Undoing a delete or a merge** puts the same row back with its id and times. It is refused, with a message, when the name is used again or the parent is gone, archived, no longer top-level or of another kind.

### Where the code lives

- One new feature, **categories**, with the same parts as the wallets feature: the page, its form, its commands, a small store for the chosen category, and its rules as pure functions.
- The form uses react-hook-form as `docs/architecture.md` describes. The undo message, text field, select and button are the existing shared ones.
- The Wallets page stays as it is. The two pages look alike, but a shared list-and-pane layer is not part of this work.

### Keyboard

| Key | Does |
|---|---|
| `c` | opens Categories |
| `n` | starts a new category, on the Categories page |
| Up, Down | chooses the category above or below in the open tab, across parents and children |
| Left, Right | changes the tab, when a tab has the focus |
| Enter | saves the form |

- Merge, archive, bring back and delete of the chosen category are palette commands without a shortcut. Merge opens the "Merge into" select and focuses it.
- `n` now means two things. Today the shortcut listener runs the last registered command with a matching key, on every page, so one `n` would hide the other. A command can therefore say on which page its shortcut works, and the listener skips it elsewhere. The palette and Settings still list both.

## Testing Decisions

A good test here checks what the user or the next milestone can rely on: given this tree, this move is refused, this is the order, this comes back after undo. It does not check which SQL ran, how components are split, or that a function was called.

The seams, agreed with the user. All of them exist already.

1. **Database functions on real SQLite (main seam).** Through the in-memory test database, as the wallets tests do. Covered here:
   - the starting list: a new database and one at version 1 both get it once; every row has an icon from the set, every top-level row has a colour from the set and no child has one; a second start adds nothing, also after a delete
   - names: empty, used under the same parent, used at the top level of the same kind, in Cyrillic and with different case, by an archived category; allowed under another parent and for the other kind
   - moving: to another parent, to the top level, under a parent; refused across kinds, for a category with children, under a child, under an archived parent and under itself; the colour in both directions
   - changing the kind with children
   - merging: across levels; refused across kinds, into itself and with children; undo gives the same row back
   - archiving a parent with one child already archived, its undo, and bringing back
   - deleting, the refusal with children, undo, and each refused undo
2. **Pure functions.** The tree (order by name, case and alphabets, colour from the parent), the parents offered, the form check, the icon search, and the page-bound shortcut. Prior art: the wallet total, wallet form and shortcut tests.
3. **The page, rendered with the database functions replaced.** Choosing by arrow keys, the tabs (what each shows, the kind of a new category, following a saved one), what the form offers for a parent, a child and a new category, where an error appears, and the undo messages. Prior art: the Wallets page test.
4. **One Playwright flow, offline and by keyboard only.** First start, open Categories, see the starting list, add a child, rename it, move it, merge, archive a group, delete and undo, then restart the browser: the tree is as it was left. Prior art: the milestone 2 flow.

Also:

- Stories cover the looks, in both themes with accessibility checks: the category icon in every colour, the icon picker, the colour picker, and the category pane (new, parent with children, child, refused name, merging, archived).
- The released list in the schema test gets the table.

## Out of Scope

- The built-in categories: Transfer and Commission (milestone 8), Debt and Correction (milestone 9)
- Picking a category on a transaction, and everything that depends on transactions: moving them on a merge, refusing to delete a used category, locking its kind (milestone 4)
- Sorting the page by amount, and any counts or totals beside a category. There are no amounts yet
- Searching or filtering the categories page
- Folding groups in the tree
- Merging or archiving several categories at once
- Moving children along when their parent is merged
- More than two levels, a hand-made order, dragging, and custom icons or colours
- A button that restores the starting list

## Further Notes

Choices the planning documents leave open, accepted by the user on 2026-12-21:

1. The income categories sit under one top-level category "Income".
2. A category with children cannot be merged into another.
3. Bringing back a group brings back all its children, also one that was archived earlier on its own.

Decided while writing this spec and not asked one by one: moving is done in the form, archived categories are read-only and keep their name, a category that becomes top-level takes its old parent's colour, and the icons and colours in the table.

The milestone's "Done when" list and the common list in `docs/milestones/README.md` both apply.
