# 04: What changed

**What to build:** Below the cards the user reads which categories took more or less than usual: the expense categories, largest change first, then the income categories under their own heading. A parent opens to show its children. The verdict gets its last sentence: "Food and Home took more than usual; Transport, Health and Clothes took less."

Spec: `../spec.md` (Implementation Decisions, "Numbers", "Keys"; user stories 6 to 8, 30 to 35). The look: branch `prototype/reports`, the list of layout B.

**Blocked by:** 03 (The usual and the verdict)

**Status:** resolved

- [x] Each row shows the category, its amount in the month, its usual and the change. Rows are parents; a transaction on a child counts in its parent, as does one on the parent itself
- [x] The order is by the size of the change in money, either direction, largest first
- [x] A category with a usual and nothing this month is listed with 0. One with neither is not listed
- [x] Lines with no category stand in a row "No category", on the side of their sign
- [x] Commission is a row like any other, holding the fees
- [x] Income categories stand below under their own heading, ordered the same way. There is no switch
- [x] The bar of a row is a plain styled box drawn against the row's own usual: a mark at the usual, what is over it and what is under it told apart, also without colour
- [x] On a month with no comparison, rows show the amount only, are ordered by amount, and each bar is drawn against the largest row of its list
- [x] Up and down move through both lists. Right opens a parent and left closes it; an opened parent shows its children with their own amount, usual, change and bar, and a row for what sits on the parent itself when both exist
- [x] Which parents are open is interface state and is not in the address
- [x] The last sentence of the verdict names up to three expense categories that took more and three that took less, largest first, skips a change under 1% of the usual expense, and is left out with nothing to name or nothing to compare with
- [x] On the current month the rows compare by the same day, as the card does
- [x] Stories: a row over, under, empty now, with no comparison, and a parent open

## Answer

"What changed" stands below the card: the expense categories, then the income categories under "Income".

- **The read:** `reportRowsQuery` also gives the category's `name`, `icon`, `color` (the parent's for a child) and `parentId`, `parentName`, `parentIcon`.
- **The sums:** `categoryLinesOf` in `logic/category-lines.ts`, returned by `reportOf` as `lines: { expense, income }`. A line has `key`, `categoryId`, `name`, `icon`, `color`, `amount`, `before` (its usual, or the year before), and a parent has `children`. `sideOf` in `logic/side-of.ts` gives the side of a row, for the card and the lists.
- **The verdict:** `categoriesSentenceOf` in `logic/categories-sentence.ts`, pushed last in `verdictOf` as the pattern `categories`. On the current month the 1% is of the whole usual month, not of the usual up to today, which is next to nothing on the first days.
- **The lists:** `components/change-lists.tsx` holds the keys and the one Tab stop of both lists, `change-list.tsx` one list, `change-row.tsx` a row, `change-bar.tsx` its bar. Which parents are open is in `stores/open-parents.ts`.

For ticket 06:

- **Keys:** `onKeyDown` in `change-lists.tsx` handles up, down, right and left. Enter is free: today it only makes the row the Tab stop, as a click does (`onChoose`, which sets `at`). Moving does not choose.
- **Chosen:** `change-row.tsx` gives `ListRow` a fixed `chosen={false}`. Pass whether the row's `line.key` is the chosen one.
- **The key of a line:** the category's id, `<id>-itself` for what sits on a parent beside its children, `none-expense` and `none-income` for "No category".
- The page is still one pane, whose start is the page itself and not a row.

Readings that the spec does not settle:

- The row for what sits on the parent itself is called "Food itself". It shows only beside a child.
- "No category" is never named in the verdict: "No category took more than usual" would say the opposite.
- The bar is as long as the larger of the amount and the usual. What is over is solid, what is missing is a dashed outline.
- Left on a child closes its parent and moves to it.
- The title stays "What changed" on a month with no comparison. A list with no rows is left out with its title.
- While a step is being read, the names of the month before stay with no numbers, so that the keyboard and the scroll place are kept.
- A category whose transactions cancel out to 0, with no usual, is not listed, unless a child of it is.
