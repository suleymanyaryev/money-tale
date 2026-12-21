# People, events, tags and shops

Status: ready-for-agent

Milestone: `docs/milestones/05-people-events-tags-and-shops.md`. Product rules: the sections "People, events, tags and shops" and "Quick line" of `docs/planning/feature-scope.md`. Tables: `docs/planning/data-model.md`. Words in **bold** are defined in `GLOSSARY.md`. Builds on `.scratch/entering-single-lines/spec.md` (milestone 4).

## Problem Statement

I can now type a line per transaction, but a transaction still only knows its item, category, wallet, date and note. The rest of what I want to remember has nowhere to go: that the chocolate was for my wife, that the dates were for Ramadan 2026, that the soap was for the home in Ashgabat, that I bought it at Ak Gaya. Today I would have to put that in the note, where it is free text I can never count or filter, and where "wife", "Wife" and "my wife" become three different things. The quick line even marks `@wife`, `#home-ag`, `^ramadan` and `shop:` as pieces it cannot read yet.

## Solution

Every transaction gets four more fields, each picked from its own list: **People** (any number), **Tags** (any number), one **Event** and one **Shop**.

- The quick line reads `@` for a person, `#` for a tag, `^` for an event and `shop:` for a shop. `@wife @son #home-ag chocolate 20` saves one line with two people, one tag and the item. "Reads as" shows each of them and where it came from.
- Every marker's name is now one word, and `_` stands for a space, as in Tailwind's arbitrary values: `^Ramadan_2026`, `shop:Ak_gaya`, and also `/fruits_&_veggies` and `$home_balance`. The item, which has no marker, still runs over spaces.
- While I type a name after one of these markers, suggestions show from that list. A new person, tag, event or shop is made only when I choose "Create …", exactly as a new item is today.
- The batch grid gets the columns People, Tags and Event, written as in the quick line (`@wife @son`, `#home-ag`, `^Ramadan_2026`). A line's shop is written in the "More" cell as `shop:…`, next to `?` and `date:`. The details pane gets the rows People, Tags, Event and Shop, and writes them back in its "As a quick line".
- The day-card rows show a transaction's people, tags and event in their smaller line.
- A new **Lists** page, with a tab for each of People, Events, Tags and Shops, lets me rename, merge and delete entries. A chosen entry shows its latest transactions, and an event shows its dates on a timeline. An event also has a start date and an end date, each optional on its own. A merge moves every transaction to the kept entry, and a transaction that had both ends with one link. An entry a transaction uses cannot be deleted. Merges and deletes can be undone.

Everything works by keyboard and with no connection.

## User Stories

People on a transaction

1. As the user, I want to say who an expense was for by picking one or more people, so that I can later see what I spent on each of them.
2. As the user, I want to say who an income was from by picking a person, so that the same list covers both directions.
3. As the user, I want a person entry to be a single person, a group such as Guests or Sisters, or an organisation such as my employer, so that one list covers everyone money is for or from.
4. As the user, I want a transaction to hold a person only once, so that a person is never counted twice on one line.
5. As the user, I want a transaction with no people to be fine, so that I add people only when they matter.

Events on a transaction

6. As the user, I want to put a transaction under one event, such as Ramadan 2026 or the renovation, so that I can later add up an occasion.
7. As the user, I want a transaction to have at most one event, so that an occasion's total never counts a line twice.
8. As the user, I want to give an event a start date, an end date, both or neither, so that a renovation that has started can have no end yet.
9. As the user, I want an event's end date never to be before its start date, so that a range is never nonsense.
10. As the user, I want a transaction outside an event's dates still to be allowed under that event, so that a gift bought before Ramadan can count for Ramadan.

Tags on a transaction

11. As the user, I want to add any number of tags for what no other field says, such as `home-ag`, so that the note stays free of labels.
12. As the user, I want tags to be flat, with no parent, so that the list stays simple.
13. As the user, I want a transaction to hold a tag only once, so that the tag list on a line is clean.

Shops on a transaction

14. As the user, I want to say where I bought something by picking a shop, so that I can later compare shops.
15. As the user, I want a shop to be a name only, so that two branches are two shops only when I name them so.
16. As the user, I want a transaction to have at most one shop, so that a purchase has one place.

The quick line

17. As the user, I want `@wife` to pick the person Wife, so that I type who it was for in the same line.
18. As the user, I want several `@` pieces on one line, such as `@wife @son`, so that a line can be for more than one person.
19. As the user, I want `#home-ag` to pick a tag, and several `#` pieces on one line, so that I label a line as I type it.
20. As the user, I want `^Ramadan_2026` to pick the event Ramadan 2026, so that I put a line under an occasion.
21. As the user, I want `shop:Ak_gaya` to pick the shop Ak gaya, so that a spend from memory can say where it was.
22. As the user, I want every marker's name to be one word with `_` for a space, so that where a name ends is never a guess.
23. As the user, I want `@wife potato 5` to read Wife as the person, Potato as the item and 5 as the amount, so that a marker followed by more words just works.
24. As the user, I want `/fruits_&_veggies kiwi 14` and `$home_balance` to work the same way, so that one rule holds for every marker.
25. As the user, I want a second, different event or shop on one line marked as unreadable with the reason, so that the app never guesses which one I meant.
26. As the user, I want the same person, tag, event or shop typed twice kept once, with a warning in "Reads as", so that a repeat never stops me from saving.
27. As the user, I want an unknown person, tag, event or shop marked as unreadable with "Pick one, or choose Create …", so that a typo never becomes a new entry.
28. As the user, I want Enter to save nothing while such a piece is unreadable, so that a half-read line never becomes wrong data.
29. As the user, I want the "Reads as" box to show People, Tags, Event and Shop with "typed" as where they came from, so that I see the whole line before I press Enter.
30. As the user, I want these pieces in any order, with the note still last, so that I type in the order I remember.
31. As the user, I want names found without regard to letter case, so that `@Wife` and `@wife` are the same person.
32. As the user, I want "Create …" to keep the letter case I typed, so that `^Ramadan_2026` creates "Ramadan 2026".
33. As the user, I want taking a suggestion to write its name with `_` for the spaces, so that the line reads back the same.
34. As the user, I want `@`, `#`, `^` and `shop:` no longer to say "comes in milestone 5", so that the line reads them.
35. As the user, I want the example lines shown under an empty quick line to include a person and a tag, so that I remember the new markers.

Suggestions and "Create …"

36. As the user, I want suggestions from the people list while I type after `@`, so that I pick an existing person instead of making a spelling variant.
37. As the user, I want suggestions from the tag, event and shop lists after `#`, `^` and `shop:`, so that each field has its own list.
38. As the user, I want "Create …" offered for an unknown person, tag, event or shop, so that the lists grow as I type.
39. As the user, I want Enter never to take "Create …" unless I moved onto it, and Tab to take it directly, so that it works as it does for items.
40. As the user, I want a person, tag, event or shop made only through "Create …", and never by a plain Enter, so that every new entry is made on purpose.
41. As the user, I want a new event made from the line to have no dates, so that I can add them later on the Events page.
42. As the user, I want Enter on a suggestion that equals what I typed to take it and enter the line, so that a known person costs no extra key.

The batch grid

43. As the user, I want People, Tags and Event columns in the batch grid, so that I see and fix them as I fix the rest of a line.
44. As the user, I want a People cell to show `@wife @son` and a Tags cell `#home-ag #work`, written as in the quick line, so that a cell and a line read the same.
45. As the user, I want to edit a People, Tags or Event cell by typing the same pieces, adding or removing one, with suggestions and "Create …" for the name I am typing, so that fixing works like typing.
46. As the user, I want to clear a People, Tags or Event cell to remove them, so that a wrong pick is easy to undo.
47. As the user, I want a line's shop written in the More cell as `shop:Ak_gaya`, next to `?` and `date:`, so that a rare field does not take a column.
48. As the user, I want suggestions for the shop name while I type after `shop:` in the More cell, so that the More cell works like the quick line.
49. As the user, I want a value the app cannot read to stay in the cell, marked with the reason, and not be kept, so that nothing wrong is saved.
50. As the user, I want a line with two people and two tags to show both people and both tags in its row, so that I trust what was saved.

The details pane

51. As the user, I want People, Tags, Event and Shop rows in the details pane, so that I see and fix them on an older transaction.
52. As the user, I want the same editors and suggestions there as in the grid, so that there is one way to fix things.
53. As the user, I want the "As a quick line" to include `@`, `#`, `^` and `shop:`, so that I learn the shorthand from my own data.
54. As the user, I want that written-back line to read back to the same fields, so that the shorthand and the fields always agree.

The list

55. As the user, I want a day-card row's smaller line to show its people, tags and event written as in the quick line (`Sweets · @Wife @Son · #home-ag`), so that I recognise a transaction without opening it.
56. As the user, I want people, tags and event shown with their markers everywhere on the Transactions page, so that they never look like a note and I learn the shorthand.

The Lists page

57. As the user, I want one Lists page in the sidebar with a tab for People, Events, Tags and Shops, and a key that opens each tab, so that I can tidy each list without four sidebar entries.
58. As the user, I want each tab to list its entries by name, written as I type them (`@Wife`, `^Ramadan_2026`), with how many transactions use each, so that I find one quickly and see what is unused.
59. As the user, I want a chosen entry to show its latest transactions, so that I see what a merge or delete would touch.
60. As the user, I want an event's dates drawn on a timeline that runs on to today when it has no end, so that an ongoing event reads as ongoing.
61. As the user, I want to rename an entry, and see the new name on every transaction at once, so that a spelling I regret is fixed everywhere.
62. As the user, I want a name used once in its list, whatever the letter case, so that there are no near-duplicates.
63. As the user, I want a name trimmed and never empty, so that the lists stay clean.
64. As the user, I want to set or clear an event's start and end dates on the Events page, so that I can add them after creating the event from the line.
65. As the user, I want to merge one entry into another and have every transaction move to the kept one, so that duplicates disappear without losing history.
66. As the user, I want a transaction that had both merged people, or both merged tags, to end with one link to the kept entry, so that a merge never doubles a link.
67. As the user, I want to undo a merge right after it, with every transaction back as it was, including those that had both entries, so that a merge is safe to try.
68. As the user, I want to delete an entry only when no transaction uses it, with the reason otherwise, so that history is never broken.
69. As the user, I want to undo a delete right away, so that a wrong key costs nothing.
70. As the user, I want the pages to have no Add button, so that a new entry is made only from the suggestions.
71. As the user, I want these pages to work by keyboard and offline like the Items page, so that the app feels the same everywhere.
72. As the user, I want merge and delete in the command palette only when they can happen, so that the palette never offers what cannot.

Deleting and restoring transactions

73. As the user, I want deleting a transaction to remove its people and tags links with it, so that no link points to nothing.
74. As the user, I want undoing that delete to bring the transaction back with the same people, tags, event and shop, so that undo is complete.
75. As the user, I want that undo refused with the reason when one of its people, tags, its event or its shop has been deleted since, so that nothing comes back half.

## Implementation Decisions

### Tables

- Six new local-only tables and two new columns, exactly as the milestone lists them:
  - `people`, `tags`, `shops`: `name`, `created_at`, `updated_at`.
  - `events`: `name`, `start_date`, `end_date`, `created_at`, `updated_at`. The dates are calendar days, each optional on its own.
  - `transaction_people`: `transaction_id`, `person_id`. `transaction_tags`: `transaction_id`, `tag_id`. Each link row has its own id, as ADR 0003 asks.
  - `transactions` gets `event_id` and `shop_id`, both optional.
- Indexes: `transactions.event_id`, `transactions.shop_id`; on each link table, both of its columns.
- `receipt_people` and `receipt_tags` are not made here; they come with receipts (milestone 6).
- Every new table and column is added to the released list in the schema test when this ships.
- No migration: no stored row changes. Old transactions simply have no people, tags, event or shop.

### Database functions

One new module per entity: people, events, tags, shops. Each function checks its rules inside the same write transaction as the write, with the existing integrity error and the existing name uniqueness check, as the items module does.

**Every list (people, events, tags, shops).**

- Query: every entry. Events with their dates.
- **Add** (from "Create …") takes a name. Names are trimmed, not empty, and used once in their own list ignoring case. An event is added with no dates.
- **Save** renames. For an event it also sets or clears each date; when both are set the end is not before the start.
- **Merge** takes the entry to remove and the one to keep. They must differ. Every transaction moves to the kept entry. It returns what its **Undo** needs, and Undo puts the removed row back and every transaction exactly as it was. Undo is refused when the name is used again.
- **Delete** refuses an entry a transaction uses ("“Wife” has transactions. Merge it into another person first."). It returns the row; **Restore** puts it back, refused when the name is used again.

**People and tags merge** works on link rows, because a transaction may have both entries:

- A link of the removed entry on a transaction that does not have the kept one is moved: its `person_id` (or `tag_id`) changes to the kept one. Its id stays.
- A link of the removed entry on a transaction that already has the kept one is deleted, so the pair is stored once.
- The result names the moved link ids and the deleted link rows. Undo moves the first back and inserts the second again with their ids.

**Events and shops merge** changes `event_id` or `shop_id` on the transactions and returns their ids, as the items merge does.

A name may be the same as one in another list, such as a tag named like a category. The feature scope's "a tag should not repeat another field" is advice, not a check.

**Transactions.**

- The draft gets `personIds`, `tagIds`, `eventId` and `shopId`.
- **Add** writes the transaction and its link rows in one write transaction. It refuses a person, tag, event or shop that does not exist, and stores a repeated id once.
- **Change** takes people and tags as the whole new set. It deletes only the links that left and inserts only the ones that came, so a link that stays keeps its row (the sync-friendly shape of ADR 0003). `eventId` and `shopId` can be set or cleared.
- **Delete** deletes the transaction's link rows in the same write transaction, and returns the row with its people and tag ids.
- **Restore** puts the row and its links back with their ids. It refuses, with a message naming what is gone, when a person, tag, the event or the shop has been deleted since, as it does today for the wallet, category and item.
- The month query, the batch query and the details read return each transaction's people and tag ids alongside the row.

### The quick-line reader

The existing pure function grows. It stays the main seam and is changed test-first.

- In: also all people, tags, events and shops.
- New piece kinds: person, tag, event, shop.
- **A marker's name is one word** for every marker: `/`, `$`, `@`, `#`, `^` and `shop:`. `_` in it stands for a space, as in Tailwind's arbitrary values, so `^Ramadan_2026` is "Ramadan 2026". The word ends at the next space; the words after it are read as they would be on their own, so `@wife potato 5` reads person Wife, item Potato, amount 5. This replaces milestone 4's "longest known name wins" for `/` and `$`: `/fruits_&_veggies kiwi 14` is now the way to write a category with spaces, and `/fruits & veggies kiwi 14` now reads `/fruits` as the category and `& veggies kiwi` as the item.
- Names never contain `_`, so the reader needs no escape for it.
- Names are found ignoring letter case. "Create …" passes the name as typed, with `_` turned into spaces, so `^Ramadan_2026` creates "Ramadan 2026".
- The bare text (the item) keeps today's rule: it runs over spaces until the next marker or number.
- `@` person and `#` tag may repeat on a line. The same person, tag, event or shop typed twice is kept once, and the reading carries a warning for it ("@wife twice, kept once") that "Reads as" shows. A warning never stops Enter. Two different events or two different shops are unreadable ("A line has one event."), like two categories.
- An unknown name is unreadable: "No person “ali”. Pick one, or choose Create …", and the same for tag, event and shop.
- The four milestone-5 entries leave the list of later-milestone markers.
- The draft gets the people, tags, event and shop. "Reads as" shows each with the source "typed".
- The name being typed at the end is reported with its list (person, tag, event, shop), for the suggestions.
- Writing a transaction back as a quick line adds `@name` per person, `#name` per tag, `^name` and `shop:name`, before the note, with `_` for the spaces in every marker's name, `/` and `$` included.

### Suggestions

- The suggestion function takes the four new lists. Each offers "Create …" for a typed name that is not in it, as items do; categories and wallets still never do.
- "Create …" calls the list's Add, then the line or cell is read again, as with items today. An Add refused (a name already used in that list) shows its reason where the line's reason shows.
- Taking a suggestion after a marker writes its name with `_` for the spaces.

### Cells and the details pane

- The grid's fields become Item, Amount, Category, Wallet, People, Tags, Event, Note, More, then what is stored.
- The People, Tags and Event cells are written as in the quick line: `@wife @son`, `#home-ag #work`, `^Ramadan_2026`. Each is read with the reader's own piece reading, so a cell and the line can never disagree. A cell takes only its own marker; another piece is unreadable ("Only @ people go here."). An unknown name says "Pick one, or choose Create …". A repeat is kept once. People and Tags give the whole new set. An empty cell clears the field.
- Suggestions are for the piece being typed at the end of the cell.
- The More cell reads `?`, `date:` and `shop:Name`.
- The details pane gets the rows People, Tags, Event and Shop, with the same editors. "Stored as" says how many people and tags are linked, and for the event its dates when it has them. It shows no ids.

### The list

- A day-card row's smaller line adds the people, tags and event in quick-line notation (`@Wife @Son`, `#home-ag`, `^Renovation`), between the category and the note. The shop is shown in the details pane, not in the row.

### The Lists page

Chosen from the prototype, variant C.

- One new section, **Lists**, after Items and before Settings, with the shortcut `l` outside the pages that own `l`.
- **It is a nested page in the TanStack router.** `/lists` is a parent route whose page draws the title, the tab row and an outlet. Its children are `/lists/people`, `/lists/events`, `/lists/tags` and `/lists/shops`, one per tab; each draws the list column and the pane. `/lists` alone redirects to `/lists/people`. The tabs are links, so the tab is in the URL, survives a reload and works with Back. Every route file only mounts a page from the lists feature, as the architecture asks.
- The sidebar marks Lists as current on every child route, not only on `/lists` exactly (the other sections stay exact).
- On the Lists page `p`, `e`, `g` and `o` open the People, Events, Tags and Shops tab, and each tab is also a palette command that opens it from anywhere.
- Left column: the title, a tab row of the four lists, and the chosen list's entries by name, written with their marker as typed in the quick line (`@Wife`, `^Ramadan_2026`, `shop:Ak_gaya`), each with its number of transactions. A line under it says new entries come from the quick line.
- Right pane, for the chosen entry:
  - the name, editable
  - for an event, a timeline of the current year with its range and today marked; with a start and no end it runs on to today ("2 Nov 2026 → goes on"); with no dates it says so. Under it the start and end date fields, each optional
  - "Latest transactions": the five newest that use it, with date and amount, or "None, so it can be deleted"
  - Merge (a select of the other entries in the same list) and Delete, with undo, in the command palette only when they can happen
- No Add button and no add command: an entry is made only by "Create …".
- The chosen entry is interface state, not stored and not in the URL, as on the Items page; changing tab clears it.
- At phone width it behaves like the Items page: the list, then the pane full screen with Back.

### The Transactions page

Chosen from the prototype, variant A: every new field is written in quick-line notation.

- Day-card row: as above.
- Batch grid: the columns People, Tags and Event hold `@Wife @Son`, `#home-ag`, `^Ramadan_2026`, each kind in its own colour. More holds `shop:Bereket_bazaar` and `?`.
- "Reads as": today's table with the rows People, Tags, Event and Shop added after Wallet, each with its source. A repeat shows as a warning line ("@wife twice, kept once") above the red lines of what cannot be read.
- Details pane: today's field, value, stored-as table with the rows People, Tags, Event and Shop; values in notation, "Stored as" says "2 linked", or the event's dates. "As a quick line" includes the new markers.

### Where the code lives

- Database: one module per entity (people, events, tags, shops), and changes to the transactions module. A link-table merge shared by people and tags may live in the database layer once, since two entities use it.
- A new **lists** feature holds the Lists page. Its four tabs share one list, pane, merge select and undo code; only the event pane adds the dates and the timeline. The items feature stays as it is.
- The latest transactions of an entry and the use counts are database queries in the four entity modules.
- The transactions feature gets the reader, suggestion, cell, details, write-back and row changes. It reads the four lists from the database layer directly.
- The undo message, buttons, fields, the date field and the key labels are the existing shared ones.

## Testing Decisions

A good test checks what the user or the next milestone can rely on: given this line, these pieces and this draft; after this merge and its undo, every transaction has the links it had. It does not check which SQL ran, how components are split, or that a function was called.

The seams are the three that milestone 4 already uses. No new seam is needed.

1. **Database functions on real SQLite (main seam).** Through the in-memory test database, as the items, categories and transactions tests do. Covered:
   - each list: names (empty, used, other case, Cyrillic), add, rename, delete refused when used, delete and restore, restore refused when the name is used again
   - events: no dates, a start only, an end only, both; end before start refused; clearing a date
   - people and tags merge: a transaction with only the removed entry moves; **a transaction with both ends with one link**; undo puts both kinds of transaction back exactly
   - events and shops merge and its undo
   - transactions: add with two people and two tags, a repeated id stored once, an unknown person or tag refused; change replaces the set and keeps the rows of links that stayed; clearing event and shop; delete removes the links; restore brings them back; restore refused when a person, tag, event or shop is gone
   - the month and batch queries return people and tags
2. **Pure functions.** Prior art: the quick-line reader, cell value, suggestion and details tests.
   - **The quick-line reader, test-first:**
     - `@wife potato 5` reads the person and the item
     - two people and two tags on one line
     - `_` as a space after every marker (`^Ramadan_2026 dates 40`, `shop:Ak_gaya`, `/fruits_&_veggies kiwi 14`, `$home_balance`), with the words after it read on their own
     - the milestone 4 cases rewritten for one-word names, and `/taxi 20` and `$cash 20` read as before
     - two different events or shops unreadable; the same person, tag, event or shop twice kept once with a warning, and Enter still saving
     - an unknown person, tag, event or shop
     - letter case: found ignoring case, created as typed
     - the name being typed at the end for each new list
     - the four markers no longer named as milestone 5
   - Writing a transaction back as a quick line with people, tags, event and shop, which the reader reads back to the same fields.
   - Reading the People, Tags, Event and More cells, including another marker in a cell.
   - Suggestions with "Create …" for the four lists, and a taken name written with `_`.
   - The day-card row's smaller line with people, tags and event.
3. **The pages, rendered with the database functions replaced.** Prior art: the Items and Transactions page tests.
   - Transactions page: "Reads as" with people and tags and a repeat warning; "Create …" for a person by Tab and by moving onto it, and never by a plain Enter; a grid row with two people and two tags.
   - The Lists page: `/lists` redirecting to People, each child route showing its list, switching tabs by key and by link, rename, merge, delete refused with its reason, undo, and the event pane with no dates, a start only, and both.
4. **One end-to-end test** for the milestone flow, as earlier milestones have: create a person and a tag from the quick line, save a line with two people and two tags, see both in its row, merge two people on the People page, and see one link left; offline.

Stories: the new columns change the batch grid, details pane and "Reads as" stories, so their existing stories get a case with people and tags. The Lists page gets stories for its pane only if it has several visual states (the event pane with no dates, a start only, and both, and its timeline).

## Out of Scope

- A person's page with their debt (milestone 9). Debt transactions and the rule "exactly one person" come then.
- Receipts, and setting the shop, tags, people and event once for a whole receipt (milestone 6), with `receipt_people` and `receipt_tags`.
- Transfer halves carrying the same tags (milestone 8).
- Filtering or searching by these fields (milestone 10).
- Event budgets and event pages with totals (later versions).
- Suggesting an event by the line's date, or warning when a line is outside an event's dates.
- Archiving people, events, tags or shops.
- Adding an entry from its list page.
- Products and price history by shop (milestones 7 and 13).

## Further Notes

- Decided with the user on 2026-12-21, after the first draft:
  - cells use the quick-line markers, not commas
  - a repeat is kept once with a warning
  - every marker's name is one word with `_` for a space, also for `/` and `$`
  - names never contain `_`
  - "Create …" keeps the typed letter case
  - no check that a tag differs from the other lists
  - an event's two dates are each optional
  - the shop is not shown in the day-card row
- The look was chosen from a prototype on the branch `prototype/people-events-tags-and-shops` (worktree `money-tale-prototype-labels`): run `pnpm dev` there and open `/prototype-labels?variant=A` for the Transactions page and `?variant=C&screen=people` for the Lists page. The choice, made by the user on 2026-12-21: **variant A for the Transactions page, variant C for the Lists page.** Variant B (chips) was not chosen. The prototype's code is not to be copied: it has no tests or storage, and its reader is rough.
- `docs/planning/feature-scope.md` (Quick line, and the rules for events and tags) and the milestone file were updated to match in the same change.
- One-word marker names change milestone 4's reading of `/` and `$`. The existing reader tests for "the longest known name" are rewritten, not deleted: the same lines with `_`.
- `docs/milestones/05-people-events-tags-and-shops.md` has the "Done when" boxes; tick them there when this ships.
