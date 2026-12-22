# 05: The built-in categories Transfer and Commission

**What to build:** Every database, new and old, gets the two **Built-in categories** a transfer needs: Transfer, which the app alone uses, and Commission, which is the category of a **Fee** and can also be picked by hand for a fee paid elsewhere. They sit outside the list the user manages: the Categories page shows them as "Built in" and offers nothing for them.

Spec: `../spec.md` (Tables; Database functions: categories; The quick-line reader: `/transfer`; Suggestions; The Categories page; user stories 41 and 73 to 78).

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] A new migration inserts `transfer` (Transfer, no kind) and `commission` (Commission, kind expense) with fixed ids, each with an icon and a colour from the app's sets; it runs on an empty database and on one at the previous version, and changes no transaction
- [x] The category kind is "expense, income or empty" in the code's types, and nothing that reads a kind breaks on the empty one
- [x] Rename, move, change of kind, merge in either direction, archive and delete are refused for both, with the existing integrity error
- [x] A user category cannot be saved with the name Transfer or Commission, without regard to capitals
- [x] `/commission 5` saves an ordinary expense in Commission, and Commission is among the category suggestions of the quick line, the cell and the details
- [x] Transfer is never among the category suggestions; `/transfer` on a line is unreadable with a hint to type `$from > $to amount`; the database layer refuses `transfer` as the category of an ordinary transaction
- [x] The Categories page shows a "Built in" group with both, each with its icon and one line saying what makes it
- [x] They cannot be chosen for the pane and are never offered as a parent or as a side of a merge; the page's counts and lists of the user's categories are as before
- [x] Story: the Categories page's "Built in" group

## Comments

- Icons and colours: Transfer has `repeat` and Commission has `percent`, both on `slate`, as in the prototype. No icon was added to the set.
- The Categories feature takes the built-in rows out where the page and the commands read the query (`logic/own-categories.ts`), so everything below them still has a kind that is never empty. The database refuses them where a category is read for any write.
- The two names are refused at every place of the tree, under a parent and in both kinds.
- A category the user already had with one of the names can be edited, moved and restored with its name kept. In the quick line and the category cell the name means the built-in one, so a category of the user named Transfer cannot be typed or suggested until it is renamed.
- `/transfer` and "Transfer" typed in a category cell give the same hint: "For a transfer, type $from > $to amount in the quick line."
- The "Built in" group shows under the lists of both tabs.
- `readCategory` in the transactions module refuses `transfer` always, also on a restore and on a change of a row already in it. The transfers module (06, 09) writes and restores its rows itself.
