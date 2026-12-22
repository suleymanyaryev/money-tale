# 05: The built-in categories Transfer and Commission

**What to build:** Every database, new and old, gets the two **Built-in categories** a transfer needs: Transfer, which the app alone uses, and Commission, which is the category of a **Fee** and can also be picked by hand for a fee paid elsewhere. They sit outside the list the user manages: the Categories page shows them as "Built in" and offers nothing for them.

Spec: `../spec.md` (Tables; Database functions: categories; The quick-line reader: `/transfer`; Suggestions; The Categories page; user stories 41 and 73 to 78).

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] A new migration inserts `transfer` (Transfer, no kind) and `commission` (Commission, kind expense) with fixed ids, each with an icon and a colour from the app's sets; it runs on an empty database and on one at the previous version, and changes no transaction
- [ ] The category kind is "expense, income or empty" in the code's types, and nothing that reads a kind breaks on the empty one
- [ ] Rename, move, change of kind, merge in either direction, archive and delete are refused for both, with the existing integrity error
- [ ] A user category cannot be saved with the name Transfer or Commission, without regard to capitals
- [ ] `/commission 5` saves an ordinary expense in Commission, and Commission is among the category suggestions of the quick line, the cell and the details
- [ ] Transfer is never among the category suggestions; `/transfer` on a line is unreadable with a hint to type `$from > $to amount`; the database layer refuses `transfer` as the category of an ordinary transaction
- [ ] The Categories page shows a "Built in" group with both, each with its icon and one line saying what makes it
- [ ] They cannot be chosen for the pane and are never offered as a parent or as a side of a merge; the page's counts and lists of the user's categories are as before
- [ ] Story: the Categories page's "Built in" group
