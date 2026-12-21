# 06: The Lists page with People

**What to build:** A new Lists section, with the key `l`, lets me tidy my people. It is a nested page: `/lists` redirects to `/lists/people`, and the tab row's People tab is a link, so the tab is in the URL. On the page `p` opens People, and "People" is a palette command from anywhere. The list shows each person as I type them (`@Wife`) with how many transactions use them. Choosing one shows a pane with the name to rename, the five latest transactions that use them, and Merge and Delete with undo. Merging Mom into Mother moves every transaction to Mother, and a transaction that had both ends with one link; undo puts every transaction back exactly. A person a transaction uses cannot be deleted, with the reason. There is no Add button. At phone width it works like the Items page. The look is variant C of the prototype (see the spec's Further Notes).

Spec: `../spec.md` (The Lists page; Database functions: Every list, People and tags merge; Where the code lives).

**Blocked by:** 02 (People from the quick line)

**Status:** ready-for-agent

- [ ] Routes: `/lists` is a parent route with the title, the tab row and an outlet; `/lists/people` is its child; `/lists` alone redirects to `/lists/people`; the route files only mount pages from the lists feature
- [ ] The sidebar has Lists after Items and before Settings, with `l`, and marks it current on every child route
- [ ] On the page `p` opens the People tab; a palette command opens it from anywhere
- [ ] The list shows each person with its marker and use count; the chosen person is interface state and changing tab clears it
- [ ] Renaming follows the name rules and shows the new name on every transaction at once
- [ ] The pane shows the five latest transactions that use the person, or "None, so it can be deleted"
- [ ] Merge moves links of the removed person: a link on a transaction without the kept one changes its person and keeps its id; a link on a transaction with both is deleted; undo moves the first back and re-inserts the second with their ids; undo is refused when the name is used again
- [ ] Delete is refused while a transaction uses the person ("“Wife” has transactions. Merge it into another person first."); delete and its undo work otherwise
- [ ] Merge and Delete are in the command palette only when they can happen
- [ ] Done when: merging two people leaves one link on a transaction that had both (test on real SQLite); an entry a transaction uses cannot be deleted
- [ ] A page test covers the redirect, rename, merge, delete refused with its reason, and undo
