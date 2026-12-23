# Finding and fixing

Status: resolved

Milestone: `docs/milestones/10-finding-and-fixing.md`. Product rules: the sections "Finding and fixing", "Transfers and fees", "Debts", "Receipts", "Quick line" and "Moving by keyboard" of `docs/planning/feature-scope.md`. Tables: `docs/planning/data-model.md`, "Transactions" (with "What a row may hold, by kind"). Decisions already made: `docs/adr/0002-transfer-is-two-linked-transactions.md`, `docs/adr/0004-the-amount-is-signed.md`, `docs/adr/0005-navigation-keys-sit-behind-a-prefix.md`. Words in **bold** are defined in `GLOSSARY.md`.

## Problem Statement

I can record everything, but I can only look back a month at a time. To find what I paid for the washing powder in spring, I step through months and read. I cannot ask what we spent on taxis for the home in Ashgabat, and the lines I marked "to finish" are scattered over the days.

Fixing is just as slow. When fifty lines sit in the wrong **Category**, I open and change each one.

## Solution

A search line stands over the list of the Transactions page. I press `prefix /` and type `/taxi #home-ag >50` in the markers I know from the **Quick line**. The matches of all dates replace the month, with their total. Every filter is a chip I can walk to and remove by keyboard. `prefix \` opens the same filters as a form, the advanced search. `prefix q` lists what is "to finish".

A match opens in the details pane, where I edit it in place as today. With `x`, Shift and an arrow, or `prefix a`, I select several transactions, change one field for all of them or delete them, and one undo brings everything back.

## User Stories

### Searching by the line

1. As the user, I want one shortcut that puts me in the search line from any page, so that I can look something up at once.
2. As the user, I want bare text to search notes, item names and product names, so that I find a thing wherever I wrote it.
3. As the user, I want the search to ignore letter case in Turkmen and Russian too, so that `täze` finds "Täze ýyl".
4. As the user, I want to filter by category, person, tag, event and wallet with the quick line's markers, so that I learn nothing new.
5. As the user, I want `item:` and `shop:` filters, so that I can ask for exactly one item or shop.
6. As the user, I want suggestions while I type a name, so that I need not remember it exactly.
7. As the user, I want archived and **Built-in categories**, and archived wallets, offered as filters, so that old transactions, transfers, debts and corrections can be found.
8. As the user, I want `from:` and `to:` with a day or a month, so that I can limit the dates.
9. As the user, I want `>50`, `<100` and `50..100`, so that I can find a transaction by its amount.
10. As the user, I want `period:` with a month or a range, so that I find the salary paid for October.
11. As the user, I want a lone `?` to filter by the "to finish" mark, so that it reads as in the quick line.
12. As the user, I want a filter on a parent category or parent item to include its children.
13. As the user, I want two values of one field to match either, and different fields to match all, so that filters combine as I expect.
14. As the user, I want a second date or amount limit to take the place of the first, so that I can correct it by typing it again.
15. As the user, I want a word that cannot be read as a filter shown with the reason, so that I do not trust a wrong result.
16. As the user, I want the list to follow while I type text, so that I can stop typing early.

### Adding, replacing and removing filters

17. As the user, I want Enter to add what I typed to the filters I have.
18. As the user, I want Shift+Enter to keep only what I just typed, so that I can start a new search in one go.
19. As the user, I want typed text to become a filter of its own, so that I can add to it and remove it like the others.
20. As the user, I want to walk the filters with the arrows and remove one with Backspace, Delete or Enter.
21. As the user, I want Backspace in an empty line to go to the last filter without removing it, so that I lose nothing by one press too many.
22. As the user, I want Esc to go back one step at a time and never drop filters from the line.
23. As the user, I want to remove a filter with the mouse too.

### The advanced search

24. As the user, I want a shortcut that opens a form with a field per filter, so that I can build a longer search or see what can be filtered.
25. As the user, I want the form and the line to show the same filters, so that I can start in one and go on in the other.
26. As the user, I want each name field of the form to take several values with suggestions.
27. As the user, I want the list and total to follow while I fill in the form.
28. As the user, I want one button that clears everything.

### The matches

29. As the user, I want the matches of all dates as day cards, newest day first.
30. As the user, I want the number of matches, money in, money out and net, changing with the filters.
31. As the user, I want that total in the wallet's currency when I filter to one wallet.
32. As the user, I want transfers and debts listed but left out of the sums over all wallets, as in the day totals.
33. As the user, I want a transfer to be one row, and with one wallet filtered to show that wallet's half.
34. As the user, I want a **Fee** found on its own when its transfer does not match.
35. As the user, I want the matching **Lines** of a receipt shown under its row, already unfolded.
36. As the user, I want to know when nothing matches.
37. As the user, I want reload and the browser's Back to keep my search.
38. As the user, I want to return to the month I was looking at when I clear the search.
39. As the user, I want the search quick with 20,000 transactions.

### To finish

40. As the user, I want one shortcut, from any page, for the list of everything "to finish".
41. As the user, I want a line to leave the list when its mark is cleared.
42. As the user, I want to go on to the line after it, so that I can work through the list.
43. As the user, I want the mark to stay when I give a category, because the amount may still be a guess.

### Editing a match

44. As the user, I want Enter on a match to open its details and edit it as today.
45. As the user, I want an edit of a transfer found through one wallet to change both halves.
46. As the user, I want the details to stay open when an edit makes the line stop matching, so that I can go on fixing it.
47. As the user, I want Enter on a fee found on its own to open its transfer.

### Selecting

48. As the user, I want `x` to select or deselect a row, and Shift with an arrow to extend the selection.
49. As the user, I want one shortcut that selects all matches, also those not drawn yet.
50. As the user, I want to select in a plain month too, not only in a search.
51. As the user, I want `x` on a receipt's row to select its listed lines.
52. As the user, I want to see how many are selected and their sum.
53. As the user, I want Esc to clear the selection before it clears the search.
54. As the user, I want to select with the mouse, by checkbox or with Shift or Cmd and a click.

### Changing and deleting many

55. As the user, I want to change one field of all selected transactions in one action with one undo.
56. As the user, I want to change category, wallet, item, date, event, shop, period, note and the "to finish" mark.
57. As the user, I want to add or remove one tag or person, so that the others on each line stay.
58. As the user, I want to empty the item, event, shop, period or note of many.
59. As the user, I want nothing changed when some rows cannot take the change, with how many and why.
60. As the user, I want to deselect the refusing rows with one press and go on.
61. As the user, I want a move to a wallet of another currency refused for many, so that 100 TMT never becomes 100 USD by accident.
62. As the user, I want to delete the selection without a dialog and undo it right away.
63. As the user, I want deleting a transfer's row to delete the whole transfer.
64. As the user, I want an undo refused whole when one of the rows has changed since.

### Everywhere

65. As the user, I want all of this by keyboard, offline, with its shortcuts in the command palette.
66. As the user, I want the shortcuts to work while the keyboard is in the Russian layout.
67. As the user, I want search readable at phone width, in light and dark.

## Implementation Decisions

### Tables

No new table, column or migration. The released list in the schema test does not change.

### Filters

- **A filter** is a field and a value. Fields: text, category, item, person, tag, event, shop, wallet, from, to, smallest amount, largest amount, period, "to finish". Names are held by id.
- **Combining.** Different fields must all match. Several values of one field match when any does; this holds for text, category, item, person, tag, event, shop and wallet. The same value is held once. From, to, both amounts and the period hold one value: a new one takes the place of the old.
- **Text** matches when every word of one text filter is found in the note, the item's name and the product's name taken together. Letter case is ignored for every alphabet. SQLite's own comparison ignores it for ASCII only, so it cannot be used alone.
- **Category and item** include the children of a parent.
- **Dates** are inclusive. A month means its first day in `from:` and its last in `to:`.
- **Amounts** are inclusive, compared without the sign, and in the currency of each transaction's own wallet. They are held as typed and read with each wallet's decimals.
- **Period** matches a transaction whose period shares a month with it. A transaction with no period never matches.
- **In the URL.** The filters are search params of the Transactions route, so reports can link to them. The route checks them; a value that cannot be read or an id that no longer exists is dropped. Editing filters replaces the history entry. The page's own commands, such as opening the add pane, keep the filters. The main navigation's link to Transactions has none.

### The search line

- The line stands at the top of the list pane, always. The reader is one pure function: text and lists in; filters, remaining text and unreadable words with their reasons out. It uses the quick line's markers and its rules for names (one word, `_` for a space, case ignored).

| Filter | Written as |
|---|---|
| text | bare words |
| category, person, tag, event, wallet | `/` `@` `#` `^` `$` |
| item, shop | `item:` `shop:` |
| dates | `from:2026-10` `to:2026-10-15` |
| amount | `>50` `<100` `50..100` |
| period | `period:2026-10` `period:2026-06..2026-11` |
| to finish | a lone `?` |

- A chip of a category that shares its name with another says what tells it apart, in the words of the change form: `/Other (expense)`, `/Other (Food, expense)`. Typing `/other` adds a filter for each of them.
- A complete filter becomes a chip at the space after it, or when its suggestion is taken. Bare text applies while it is typed, as one more text value, and becomes a chip on Enter.
- **Keys in the line:**

| Key | Does |
|---|---|
| Enter or Tab with suggestions open | takes the suggestion as a chip, stays in the line |
| Enter | adds what is typed; goes to the list |
| Shift+Enter | takes the open suggestion if any; keeps only the filters typed since the keyboard came to the line; goes to the list |
| ↑ ↓ | moves in open suggestions; otherwise ↓ goes to the list |
| ← or Backspace in an empty line | focuses the last chip |
| Esc | clears the typed text; in an empty line goes to the list, filters kept |

- An unreadable word stays in the line with its reason, and Enter does not leave the line.
- **Keys on a chip:** ← → walk, → on the last one returns to the line; Backspace, Delete or Enter removes it and focuses the one before it, else the next, else the line; Esc returns to the line; a typed character goes to the line.
- A button at the end of the line opens and closes the advanced search. A short hint of the keys shows under the line while it has the keyboard.

### The advanced search

- A form in the right pane, over the same filters, with a field for each. A name field holds chips and an input with suggestions: typing narrows them, ↓ shows all. Chips have the keys above.
- It says once how filters combine. There is no search button: every change applies at once.
- A smallest amount above the largest, or a first date after the last, is refused like a value that cannot be read: the one typed last is no filter, and the reason shows on Enter or when its field is left. Two such filters typed in the line, as in `>100 <50`, are accepted.
- Enter with nothing to take, "Go to the matches" and Esc close it and go to the list. "Clear all" removes every filter.
- **The right pane shows one thing at a time:** the form while it is open; otherwise the change form while anything is selected; otherwise the details of the chosen transaction; otherwise the add pane. Enter on a row and selecting a row close the form. Moving through the list does not.

### The list while a search is on

- The matches of all dates and all wallets replace the month's rows. The wallet picker, balance, month tabs and month flow give their place to the total. The Add button stays. `[` and `]` do nothing.
- Clearing the search brings back the month and wallet shown before it.
- A line entered in the add pane while a search is on is saved, and shows only if it matches.
- Day cards stay as they are; the day's total is of its matches. A receipt's row shows only its matching lines and starts unfolded.
- **A transfer** matches when either half does and is one row. With exactly one wallet filtered it shows that wallet's half.
- **A fee** that matches stands in its transfer's row when that matches too, otherwise as a row of its own. Enter on it opens the transfer's details.
- **Esc in the list** clears the selection when there is one, otherwise the search.
- **Drawing.** Only the first matches are drawn; more come on scrolling and when the keys reach the last one. Count, sums and "select all" cover every match.
- **A line that stops matching** leaves the list at once. Its details stay open. Down then goes to the row that came after it, Up to the one before it. When the keyboard comes back to the list it is on the row that came after, and `x` and `prefix d` take that row.

### The total

- Matches, In, Out and Net. One pure function over the matching rows, by the rules of the month's flows: with no wallet or several filtered, in the main currency at each row's stored rate, with transfer halves and debt transactions left out; with exactly one, in its currency, everything by its sign. A refund lowers Out.
- A transfer counts as one match, with its fee when both match.

### To finish

- `prefix q` replaces all filters with the "to finish" filter and puts the keyboard on the first match.
- Giving a category still does not clear the mark.

### Selecting

- The selection is interface state: the ids of the selected rows. It works in a month and in a search. Checkboxes show on the rows once anything is selected.
- `x` toggles the current row; on a receipt's row, all its listed lines. Shift with ↑ or ↓ adds the row it leaves and the row it reaches. `prefix a` selects every match, or every row of the month shown.
- Cmd or Ctrl and a click toggles a row. Shift and a click adds the rows from the last one that was clicked, toggled or current to the clicked one, both included, and selects no text of the page.
- A transfer's row stands for the whole transfer.
- A change of the filters, wallet or month clears the selection. A row that leaves the list leaves the selection.

### The change form

- It shows the number selected and their sum, one select for the field, one value field with the suggestions of that field, the action, Delete and "Clear selection".
- Fields: category, wallet, item, date, event, shop, period, note, "to finish" (yes or no), add tag, remove tag, add person, remove person. Item, event, shop, period and note can also be emptied. A new note takes the place of the old ones. No amount, quantity, rate, discount or refund mark.
- Only names that exist can be picked; nothing is created here.
- Refusals are worked out by the database when the action is pressed, not while typing. They show in the form as one line per reason with its number of rows, and a button that deselects those rows.
- Esc returns to the list with the selection kept.

### Database functions

- **Find.** Takes the filters and gives every match lightly (what the count, sums, order and selection need), and the full rows for those drawn. The split between SQL and code is the builder's, measured against the 200 ms below. All SQL stays in the database layer.
- **Change many.** Takes ids and one change; works in one write.
  - It uses the rules of changing one transaction and one transfer. A transfer is changed once, whole, whichever half was given.
  - Every row is checked before the write is kept. If any refuses, nothing is kept and the result is the refusals: id and reason.
  - Rows that already hold the value are not written and do not refuse.
  - It gives back what the undo needs.
- **What refuses,** beside the existing rules (an archived wallet or category, no rate on the date, a correction's direction, a refund in an income category, the mark cleared with no category):

| Row | Refuses |
|---|---|
| Transfer | category, wallet, item, people, event, shop, period, "to finish" |
| Fee found on its own | everything: it follows its transfer |
| Debt transaction | category, item, people, event, shop, period, "to finish" |
| Receipt line | date, shop |
| Any | a wallet of another currency |

- A category of the other kind flips the sign, as for one transaction.
- **Undo a change of many** puts back rows and links exactly as they were, in one write. It is refused whole when any of those rows or their links differ from what the change left, or are gone.
- **Delete many** removes all in one write, a transfer whole, and a receipt whose last line goes. Its undo restores all or nothing, with the existing rules of restoring.

### Keys and commands

| Shortcut | Where | Does |
|---|---|---|
| `prefix /` | any page | search line |
| `prefix \` | any page | advanced search |
| `prefix q` | any page | "to finish" list |
| `prefix a` | Transactions | select all matches |
| `prefix e` | Transactions | into the change form |
| `prefix d` | Transactions | deletes the selection when there is one; otherwise in the list the row with the keyboard, in the details the open transaction. The keyboard goes to the row after it, else the one before |
| `x`, Shift+↑/↓, Esc | list | select, extend, step back |

- All commands are in the palette. `prefix e` exists on Lists already and stays there; each works on its own page.
- `\` joins the keys a shortcut may name. `prefix /` and `prefix \` also work in the Russian layout, where those keys type other characters. The existing test that `?` is not `/` stays true.
- `x`, Shift with an arrow and Esc change no data, so they keep ADR 0005.

### Where the code lives

- Database layer: finding, and the change and delete of many beside the transactions and transfers they reuse.
- Transactions feature: the line's reader, filters, total, chips, form, change form and selection. The filters' type and their reading from the URL are exported when milestone 11 or 14 needs them, not before.
- Shared: the shortcut change only. No new page, route or feature folder.

## Testing Decisions

A good test checks what the user or the next milestone can rely on: these filters find these transactions, this change refuses these rows. It does not check which SQL ran or how components are split.

The seams are those of milestones 4 to 9, agreed with the user. No new seam.

1. **Database functions on real SQLite (main seam).** Prior art: the transactions, transfers and receipts tests.
   - each filter alone; pairs of different fields; two values of one field; all fields together
   - text in a note, an item and a product, in Turkmen and Russian with other letter case; words of one filter spread over note and item
   - parent and child; inclusive bounds; amounts in wallets of two currencies; overlapping, touching and missing periods
   - a transfer through either half, one wallet, its tag and note; a fee with and without its transfer
   - changing each field for many; each row of the refusal table; nothing written when one row refuses; a transfer given by both halves changed once
   - undo of a change with links, rate and sign exactly back; refused whole after a later change or delete
   - deleting many with a transfer and all lines of a receipt, and its undo
   - fifty transactions given a category in one action and one undo
2. **Pure functions.** Prior art: the quick-line reader, suggestions, month flows, day entries, shortcut tests.
   - the reader, test-first: each form of the table, `_` in names, unreadable words, text mixed with filters
   - adding, replacing and removing filters; URL params there and back, with broken ones
   - the total: one wallet, none, several, refunds, transfers, debts, corrections
   - the next row after one that left; extending a selection
   - `prefix /` and `prefix \` in both layouts
3. **The page, rendered with the database functions replaced.** Prior art: the Transactions page test. Every key of the tables above; the four contents of the right pane; the month back after clearing; "to finish" worked through; a refusal and "Deselect those"; one undo.
4. **One end-to-end test, offline and by keyboard only.** Prior art: the milestone 4 to 9 flows. Find by the line, add a filter in the form, reload, select all, change the category, undo, work off one "to finish" line, delete several and undo.
5. **Speed.** With 20,000 transactions in the built app in Chrome, the list and total show within 200 ms of the last key. A separate run, not part of `pnpm check`; its numbers are written in the ticket.

Stories: the search line (empty, chips, suggestions, unreadable word, focused chip), the advanced search, the total, a selected row, the change form (ready, refused).

## Out of Scope

- CSV of the matches (milestone 11); reports and grouping (milestone 14).
- Excluding filters such as `-#home-ag`, and filters for "has none".
- Saved searches.
- Changing amount, quantity, rate, discount or refund mark for many; creating a name while changing many.
- A page listing receipts. Matching a receipt's own note.
- Clearing the "to finish" mark by itself when a category is given.

## Further Notes

**Settled with the user on 2026-12-23.** All defaults of the sixteen questions, then variant D of the prototype: the line for a quick search and the form as the advanced one, `prefix /` and `prefix \`, Enter to add and Shift+Enter to replace, Backspace and Enter both removing a focused filter.

**The prototype** is on the branch `prototype/m10-finding-and-fixing`, at `/prototype-finding?variant=D`. It is throwaway: rows in memory, receipt lines not grouped, few fields in the details. Where it differs, this spec wins: refusals show when the action is pressed, and its reading of `/` by key position breaks an existing test.

**Chosen while writing, not discussed:**

1. While a search is on, the wallet picker is hidden and all wallets are searched; `$` narrows them.
2. A transfer with its fee counts as one match.
3. A fee found on its own refuses every change of many; deleting it deletes its transfer.
4. A row that leaves the list leaves the selection.
5. A filter whose name was deleted or merged away is dropped.
6. `x` on a receipt's row selects its lines.

**When this ships:** tick the boxes in the milestone file and check the common list in `docs/milestones/README.md`. In the feature scope, say what the text search covers, how filters combine, which fields can be changed for many, and that a refusal changes nothing. Add **Filter** and **Selection** to `GLOSSARY.md`.
