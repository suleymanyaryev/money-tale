# 02: Short reasons everywhere

**What to build:** Every reason given for a word that cannot be read becomes a short phrase. Today each is a full sentence, often with the name repeated and an instruction ("No category "another". Categories are added on the Categories page."). A reason keeps one wording, written where it is written today, so every place that shows it gets the short one: the quick line, the tooltip of a refused cell in the grid and the line under the grid, the slip, the details and the change-many form.

Spec: `.scratch/hints-by-pane-and-shortcuts-dialog/spec.md` (Short reasons; user stories 43, 44, 57, 58).

The style, from the spec:

- a lower-case start and no full stop
- the name is not repeated
- no instruction to go to another page
- an example of how to type the word ("such as …") is kept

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

The remaining reasons (about 70 in all, across the reading of the quick line, quantities, money, dates and periods) are rewritten in the same style.

Where a reason follows other text, the joining text is adjusted so the whole reads well. Texts that say what a line lacks ("Add an amount", "Choose a wallet") are not reasons for a word and stay as they are. The messages of the search line above the list are not touched.

This ticket does not change the layout under the quick line: the notice boxes stay, with the short text in them. Ticket 03 replaces them.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Type `tea 5 /another` in the quick line with no category "another": the reason shown for `/another` is "no category", with no sentence about the Categories page.
- [x] Type `tea 5 $bank` with no wallet "bank": the reason shown for `$bank` is "no wallet".
- [x] Type `tea 5 date:99-99`: the reason still carries an example of a day that can be typed.
- [x] In the grid of just entered, type a category that does not exist in the category cell and leave it: the tooltip of the cell is the short reason, and with the cell selected the line under the grid reads "Not kept: no category".
- [x] In the details of a transaction, type a wallet that does not exist: the field reads the typed text, " · " and "no wallet".
- [x] After Enter on `tea 5 /another`, the result reads "Nothing saved" followed by the short reason, and Enter still selects the word.
- [x] No reason shown for a word names another page to go to.
- [x] "Add an amount" and the other texts for what a line lacks read as before.

## Answer

Every reason for a typed word is a short phrase, written once where it is made. That includes the refusals of the database that show as the reason of a typed value, and the unit and size cells of the Items page.

The search line and the forms for balances, rates, dates and unit names share some of these reasons, so they show the short ones too. Refusals that are also shown alone, such as "“X” is archived. Bring it back to use it.", stay sentences.

Ticket 03 then took the repeated reason out of the result of Enter, so the sixth criterion reads "/another: no category · Nothing saved" now.
