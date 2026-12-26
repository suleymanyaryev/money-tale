# Hints by pane, a shortcuts dialog, one line under the quick line, centred list rows

Status: ready-for-agent

GitHub issue: https://github.com/suleymanyaryev/money-tale/issues/61. This spec replaces the issue's text where the two differ; the differences are listed under Further Notes. Product rules: the sections "Moving by keyboard" and the quick line rules of `docs/planning/feature-scope.md`. Reasons for the prefix: `docs/adr/0005-navigation-keys-sit-behind-a-prefix.md`. Words in **bold** are defined in `GLOSSARY.md`, or are added to it by this spec (see Implementation Decisions, Vocabulary).

## Problem Statement

Four things about hints and lists get in my way.

- **Armed hints mislead.** While the app is armed, the strip and the buttons show every key that works on the **Page**, whichever **Pane** has the keyboard. A key shown for another pane looks like it will act where the keyboard is. "Examples" even keeps its key while the add pane is covered by the details, so `prefix h` acts on a button I cannot see.
- **The shortcuts list is in the wrong place.** It is a long, flat list that is always open at the bottom of the Settings page. I cannot find a key in it, and I cannot reach it without leaving the page I am on.
- **The text under the quick line jumps.** A word that cannot be read adds a box under the hint text, so the textarea moves up when the box appears and down when it goes. The message is also longer than it needs to be: it tells me where categories are added when all I need is which word is wrong and why.
- **Rows on the Lists page look off.** The name and the count sit at the top of the row, not in its middle, unlike every other list in the app.

## Solution

- **Armed hints follow the keyboard.** Every key after the **Prefix** is either a **Page key**, which works from every pane of the page, or a **Pane key**, which works only while its pane is the **Active pane**. While armed, a pane key shows in the strip and on its button only while its pane is active. The strip lists the two kinds apart, as "This pane" and "This page". What shows is what works: a key that is not shown does nothing.
- **One dialog lists every key.** The Settings page has one row, "Keyboard shortcuts", that opens a dialog. `prefix ?` opens the same dialog on any page. It lists every key in headed groups, by page and within Transactions by pane, with the group I am in first.
- **One line under the quick line.** The line starts with the error or the warning, in short form, such as "/another: no category", and goes on with what it shows today. It never wraps, so the textarea never moves.
- **Centred rows.** On every tab of the Lists page the name, "Built in" and the count sit in the vertical middle of the row.

## User Stories

### Armed hints

1. As a keyboard user, I want the armed hints to show only the keys of the pane I am in and of the whole page, so that I never press a key expecting it to act where the keyboard is and have it act elsewhere.
2. As a keyboard user, I want the strip to list the keys of my pane under "This pane" and the keys of the page under "This page", so that I can tell which keys depend on where I am.
3. As a keyboard user, I want "This pane" to come first in the strip, so that the keys nearest to what I am doing are the first I read.
4. As a keyboard user, I want a heading with no keys to be left out, so that the strip has no empty groups.
5. As a keyboard user, I want the strip to still say "No actions on this page" when both groups are empty, so that an empty strip is not mistaken for a broken one.
6. As a keyboard user, I want a key on a button to show only while that button's pane is active, so that the buttons agree with the strip.
7. As a keyboard user, I want a key that is not shown to do nothing when I press it, so that the hints are the whole truth about what the next key does.
8. As a keyboard user with the keyboard in the list of transactions, I want "Examples" to show no key and `prefix h` to do nothing, so that the quick line does not change behind my back.
9. As a keyboard user with the keyboard in the quick line, with nothing typed, nothing just entered and no receipt open, I want "Examples" to show `H` and the strip to list it under "This pane", so that I can open the examples from where they are.
10. As a keyboard user with the keyboard in the add grid, I want `prefix h` to be hidden and do nothing, so that the grid and the quick line each own their keys.
11. As a keyboard user, I want "Examples" to have no key while the add pane is covered by the details, the selection or the search form, so that no key acts on a button I cannot see.
12. As a keyboard user, I want search, advanced search, to finish, add transactions, receipt, choose the wallet, the month keys, select all and undo to work and to show from every pane of Transactions, so that the keys I use to get somewhere do not depend on where I already am.
13. As a keyboard user who selected rows in the list, I want `prefix x`, `prefix e` and `prefix z` to work from the list as well as from the selection pane, so that I can act on a selection without first moving to its pane.
14. As a keyboard user, I want "empty the field" and "deselect those that refused" to show only while the selection pane is active, so that keys of its form do not show from the list.
15. As a keyboard user, I want delete, continue receipt, take out and add in to work from the list, the details and the add grid, so that I can act on the transaction in front of me from any of the three.
16. As a keyboard user, I want "clear all" of the advanced search to show only while the search form is active, so that it does not share `z` with clearing the selection in my head.
17. As a keyboard user, I want "export the matches" to be a key of the list, so that it shows where its button is.
18. As a keyboard user on Wallets, Categories, Items, Lists and Debts, I want the keys that act on the chosen entry to work from both the list and the form, so that these pages behave as they do today.
19. As a keyboard user on those pages, I want the keys that open or switch something (new, the tabs, archived) to be page keys, so that they work from the form too.
20. As a keyboard user, I want the page letters, the fold key and the pane numbers to keep their own hints, so that moving around looks as it does today.
21. As a keyboard user, I want the strip to end with one line, "? all keys", so that I learn the dialog exists at the moment I am looking for a key.
22. As a keyboard user, I want the Alt and Cmd keys to work exactly as today, so that this change touches only the keys after the prefix.

### Keyboard shortcuts dialog

23. As a user, I want the Settings page to have one "Keyboard shortcuts" row with a "Show" button in place of the list, so that the page is short again.
24. As a keyboard user, I want `prefix ?` to open the dialog on any page, so that I can look up a key without leaving what I am doing.
25. As a keyboard user on a Russian layout, I want `prefix ?` to work with the key that types `?` there, and also with Shift and the slash key, so that the key works whichever layout is on.
26. As a keyboard user, I want the "Show" button to carry the `?` hint while armed, so that the button teaches its own key.
27. As a user, I want the dialog to list every key in headed groups, so that I can find a key by where it works.
28. As a user, I want the groups to be General, Navigation, Transactions, Wallets, Debts, Categories, Items, Lists and Settings, so that the headings are the pages I know and not parts of the code.
29. As a user, I want Transactions split into Page, List, Search form, Selection, Details, Add pane and Quick line, so that the longest group is readable.
30. As a user, I want the keys that are no command (open commands, the arrows in the wallet list, Enter saves the form) under "General", so that the dialog is complete.
31. As a user, I want a key that cannot be used right now to be listed and to look like the others, so that the dialog is a reference and not a second strip.
32. As a user, I want a key that belongs to several panes listed in each of them, so that I find it wherever I look.
33. As a keyboard user, I want the group of the open page first, and on Transactions the group of the active pane first within it, so that the keys I most likely want are at the top.
34. As a user, I want the list never cut down to my pane, so that I can always read every key.
35. As a user, I want the dialog to say in one line what the prefix is, so that the explanation moves with the list.
36. As a keyboard user, I want Esc to close the dialog and the other shortcuts held while it is open, so that a key I press while reading does not act on the page behind.
37. As a keyboard user, I want "Keyboard shortcuts" in the command palette, so that I can open the dialog by name.
38. As a user, I want the dialog to scroll inside itself, so that the page behind does not move.
39. As a user, I want no search box in the dialog, so that it stays a plain list.
40. As a phone user, I want the Settings row to be there as the list is today, so that nothing differs by screen.

### Under the quick line

41. As a user typing in the quick line, I want one line under the textarea that holds the error or the warning and then what it shows today, so that everything about the line is in one place.
42. As a user, I want the textarea to stay where it is when an error appears or goes, so that what I am typing does not jump.
43. As a user, I want the error to be the word and a short reason, such as "/another: no category", so that I read what is wrong at a glance.
44. As a user, I want no instruction on where to add a category, so that the message is not longer than the problem.
45. As a user, I want a word that cannot be read to come before a warning, so that what stops Enter is what I see.
46. As a user with several words that cannot be read, I want the first one followed by "+N more", so that I know there is more to fix without a list of reasons.
47. As a user, I want the next word to show once I fix the one before it, so that I can work through them in order.
48. As a user, I want a warning to show only when no word is unreadable, and several warnings as the first and "+N more", so that warnings follow the same rule.
49. As a user, I want the error never cut and the rest of the line ended with an ellipsis, so that on a narrow screen I lose the hint and not the error.
50. As a user who pressed Enter on a line with a word that cannot be read, I want the result to keep only its count after the error ("/another: no category · Nothing saved"), so that the same reason is not said twice.
51. As a user who pressed Enter on a line that only lacks something, I want the result whole ("Nothing saved. Add an amount"), so that I still learn what is missing.
52. As a user, I want the error red, a warning in the caution colour and the rest muted, so that I can tell the parts apart.
53. As a user, I want the word shown as I typed it, so that I can find it in the line.
54. As a user, I want "Examples" to stay at the end of the row, so that the row looks as it does today when the line is empty.
55. As a user, I want a long result or a long "will stay" text to be cut and not wrap, so that those do not move the textarea either.
56. As a screen reader user, I want the line to stay one status text, so that I hear the error and what Enter will do together.
57. As a user fixing a cell in the grid, the slip or the details, I want the same short reason there, so that one problem has one wording everywhere.
58. As a user, I want reasons that say how to type the word ("such as date:12-18") to keep their example, so that short does not mean unhelpful.

### Lists rows

59. As a user of the Lists page, I want the name, "Built in" and the count in the vertical middle of each row on People, Events, Tags, Shops and Units, so that the rows look like the other lists in the app.

## Implementation Decisions

### Vocabulary

Three terms are added to `GLOSSARY.md`, under "Keyboard":

- **Active pane:** the pane that has the keyboard.
- **Pane key:** a key after the prefix that works only while its pane is the active one.
- **Page key:** a key after the prefix that works from every pane of a page.

No ADR: none of these decisions is hard to reverse.

### Armed hints

- A command says where it belongs: to the page, or to one or more panes. This is a new field of the command, beside the page its shortcut works on.
- On Transactions a pane key belongs to what the pane shows, not to its number: list, search form, selection, details, add grid (with the slip), quick line. The feature already names the four things pane 2 can show; the same names are used.
- A pane key counts as usable only while one of its panes is on screen and is the active pane. Dispatch, the strip and the key on a button all read the same usable commands, so "what shows is what works" needs no second rule.
- A command may belong to several panes and is usable while any of them is active.
- Ownership on Transactions:

  | Belongs to | Keys |
  |---|---|
  | Page | `/` search, `\` advanced search, `q` to finish, `n` add transactions, `r` receipt, `v` choose the wallet, `[` `]` months, `a` select all, `u` undo |
  | List | `y` export the matches |
  | List, details, add grid | `x` delete, `k` continue receipt, `o` take out, `p` add in |
  | List, selection | `x` delete the selection, `e` change, `z` clear the selection |
  | Selection | `h` empty the field, `g` deselect those that refused |
  | Search form | `z` clear all |
  | Add grid | `x` delete the entered row |
  | Quick line | `h` examples |

- The conditions each command has today (a transaction is current, a receipt is open, and so on) stay and combine with the pane.
- On Wallets, Categories, Items, Lists and Debts, keys that act on the chosen entry belong to both the list and the form. Keys that open or switch something are page keys. Settings has one pane, so every key there is a page key.
- The strip shows "This pane", then "This page". A heading with no keys is left out. Inside a group the order is the order of registration, as today. "No actions on this page" shows when both are empty.
- The strip ends with one line, "? all keys", on every page. Like the page letters, the fold key and the pane keys, `?` is in neither group.
- The strip stays a desktop-only part of the navigation.
- Alt and Cmd shortcuts are not touched.

### Keyboard shortcuts dialog

- `?` becomes a key a shortcut can name. `prefix ?` matches the typed character `?`, and also Shift with the slash key by position. Its label is the prefix followed by `?`.
- Opening the dialog is a command with a title, so the palette lists it. It works on every page.
- A command carries the group it is listed under, as a new field. It is not read from the title. Titles stay as they are, since the palette and the strip need "Add pane: …" for context.
- Groups, in this fixed order: General; Navigation (page letters, pane numbers, next and previous pane, fold); Transactions with Page, List, Search form, Selection, Details, Add pane, Quick line; Wallets; Debts; Categories; Items; Lists; Settings. Backup, rates and update keys are under Settings, since that is the page they work on.
- "General" holds undo and the four rows that are no command: open commands, the wallet above, the wallet below, save the form.
- A command that belongs to several panes is listed in each.
- A command that cannot be used now is listed and looks like the others. Every command with a key stays registered at all times, as today.
- On opening, the group of the open page moves to the top; on Transactions the group of the active pane comes first within it. The rest keeps the fixed order. The active pane is the one that was active when the dialog opened. The same rule holds when it is opened from the Settings row.
- The sentence that says what the prefix is moves from the Settings page to the top of the dialog.
- While the dialog is open the other shortcuts are held, as in the restore dialog. Esc closes it. It scrolls inside.
- The dialog is built on the same dialog parts and classes as the restore dialog. No shared dialog component is extracted in this work.
- The Settings page keeps one row in place of the group: the name "Keyboard shortcuts" and a "Show" button that carries the `?` key hint while armed. It shows on a phone too.

### Under the quick line

- One status line replaces the status line and the notice boxes. It has a fixed height of one line and never wraps.
- It has two parts joined by " · ". The first is the error or the warning of the **Typed line** the cursor is on, or nothing. The second is what the line shows today, in today's order: the result of Enter, which lines will stay, or the hint.
- First part, by priority: a word that cannot be read, then a warning, then nothing.
- A word that cannot be read shows as the word as typed, a colon and the short reason. With more than one, the first in the text shows, followed by "+N more", where N counts only further unreadable words.
- A warning shows only when no word is unreadable. With more than one, the first shows, followed by "+N more".
- There is no control to open the rest. The wavy underlines in the textarea mark every unreadable word.
- When the first part is an error, a result of Enter keeps only its count: "Nothing saved", or "0 saved, 3 left". A result with no word to point at stays whole.
- Colours: the error is red and semi-bold, a warning is in the caution colour, the second part is muted. A refused result is red only when it stands alone.
- The first part is never cut; the second ends with an ellipsis. Only when the first part alone is wider than the line is it cut too.
- "Examples" stays at the end of the row.
- The line stays the one status text of the quick line.
- The notice boxes are removed.

### Short reasons

- Reasons stay plain strings with one wording each, written where they are today. They are rewritten as short phrases, so every place that shows a reason (the quick line, the grid tooltip and the line under the grid, the slip, the details, the change-many form) shows the short one.
- The style: a lower-case start, no full stop, no repeated name, no instruction to go to another page. An example of how to type the word ("such as …") is kept.
- Samples that set the style:

  | Today | Short |
  |---|---|
  | No category "another". Categories are added on the Categories page. | no category |
  | No wallet "bank". | no wallet |
  | /oth is Other expense or Other. | Other expense or Other |
  | Several categories are named "X": /expense/X, /income/X. | several categories: /expense/X, /income/X |
  | A line has one amount. | a line has one amount |
  | Type a real day, such as date:12-18 or date:2026-12-18. | not a day, such as date:12-18 |
  | Only a transfer has a fee. For a fee paid elsewhere, type /commission. | only a transfer has a fee |
  | A tag name needs a letter or a digit. | needs a letter or a digit |

- Where a reason follows other text the joining text is adjusted to read well: "Not kept: no category" under the grid and on the slip, "bank · no wallet" in the details.
- Texts that say what a line lacks ("Add an amount", "Choose a wallet") are not reasons for a word and stay as they are.

### Lists rows

- The row of the entry list centres its content vertically, as the rows of wallets, people, categories and items do. One change covers all five tabs.

### Product rules to reword

In `docs/planning/feature-scope.md`:

- "While the app is armed it lists the keys that work and shows each one on its button" gains the two kinds of key and the active pane.
- "Warnings and reasons stand under the hint text below the two" and "with the reason under the hint text" become the one line that starts with the error or the warning.
- The sentence about where Settings lists the shortcuts, if any, points to the dialog and `prefix ?`.

## Testing Decisions

A good test here presses keys or types text as a user does and reads what is on screen: the strip, the key on a button, the dialog, the status line. It does not read the new fields of a command or the stores.

- **Armed hints, at the app shell.** The app shell test already arms the app and reads the strip and the page letters. It is the main seam: put the keyboard in a pane, arm, and read the two groups, the key on "Examples", and what a hidden key does. The Transactions command test already has "from any pane" cases for the months and the wallet; the cases for keys that stop working from another pane go beside them.
- **The `?` key, in the shortcut test.** The existing table of layouts gains `?` typed on a US and a Russian layout, and Shift with the slash key.
- **The dialog, at the app shell and the Settings page.** `prefix ?` on Transactions, Wallets and Settings; the headed groups; a key that cannot be used now; the first group by active pane; Esc; held shortcuts. The Settings page test's three cases about the list move to the dialog, and one new case covers the row. The dialog gets a story, as the restore dialog has.
- **The line under the quick line, at the Transactions page.** The page test already reads the status text after typing and after Enter. The cases that expect the notice boxes are rewritten for the one line: one unreadable word, two, a warning, an error with a result of Enter, a line that only lacks something.
- **No shift, in the quick line stories.** A story already compares sizes because of today's shift; it changes to compare the position of the textarea before and after an error. The story that expects the reason below the status text is rewritten.
- **Short reasons, in the logic tests.** The reading tests that pin each sentence are updated to the short phrase. No new test file: each reason is already pinned where it is made.
- **Lists rows, by picture.** Alignment cannot be read in the unit tests. The entry list gets a story, checked with `pnpm story:shot` in both themes.
- **One e2e case** is not needed: nothing here depends on a real browser. The existing e2e test of the prefix keys must still pass.

## Out of Scope

- A shared dialog component for the palette, the restore dialog and the new dialog.
- A search box in the dialog.
- The strip on a phone.
- Any change to the Alt and Cmd shortcuts, or to which key a command has.
- The fixed line under the search box above the list, which keeps its own rule.
- New texts for what a line lacks, for results of Enter beyond dropping the repeated reason, and for the messages of the search line.
- The same tag typed three times in a transfer giving the warning twice.

## Further Notes

Where this spec differs from the text of issue 61:

- "Examples" is in the quick line, pane 3, not in pane 2. The first acceptance criterion reads "move to the quick line", not "move to the add pane".
- The month keys work from any pane but do not move the keyboard.
- "Reads as" does not mark each unreadable word; the wavy underlines in the textarea do.
- The issue does not mention the result of Enter, which today repeats the reason.

The issue's three open questions are settled: the short reason is used in the grid too; a pane key on Transactions belongs to what the pane shows; the group is a field of the command.

Acceptance scenarios, each walked through the decisions above:

1. Transactions, add pane open, keyboard on a row of the list, press the prefix: "Examples" shows no key and the strip has no `H`. Move to the quick line with `prefix 3`, with nothing typed, nothing just entered and no receipt, and press the prefix: "Examples" carries `H`, and the strip lists it under "This pane".
2. Keyboard in the list, press the prefix: "This page" lists search, advanced search, to finish, add transactions, receipt, the wallet, the months and select all. The last line reads "? all keys".
3. Keyboard in the list, press the prefix, then `h`: the examples do not open and nothing else changes; the app is no longer armed.
4. The Settings page shows a "Keyboard shortcuts" row with a "Show" button and no list of keys. The button opens the dialog, with Settings as the first group.
5. On Transactions, Wallets and Settings, the prefix and then `?` opens the dialog with that page's group first. Esc closes it.
6. With no transaction chosen, the dialog lists "Transaction: delete" with its key under Transactions, List.
7. Keyboard in the add grid, `prefix ?`: Transactions is first and "Add pane" is first within it. From the quick line, "Quick line" is first.
8. Type `tea 5 /another` with no category "another": the line reads "/another: no category · Enter saves · Shift+Enter a new line · Esc clears the line". The textarea does not move and no box appears.
9. Type `tea 5 /mango $bank` with neither known: the line starts "/mango: no category +1 more". Change `/mango` to a real category: it starts "$bank: no wallet".
10. Type `tea 5 #trip #trip`: the line starts "#trip twice, kept once", followed by the hint.
11. On People, Events, Tags, Shops and Units, the name, "Built in" and the count are in the vertical middle of the row.
