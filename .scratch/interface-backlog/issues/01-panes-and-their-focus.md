# 01: Panes and how the focused one is marked

**Type:** grilling

**Status:** needs-triage

**Blocked by:** None

What a pane is on each page, and how the pane that has the keyboard is shown.

## The focused pane shows a border, and only when there is a choice

**The note (2026-12-25):** The focused pane has a line along its top, and it is not obvious that the pane is focused. The user's terminal multiplexer draws a thin border around the focused pane, set in slightly from its edges. Most pages start with one pane in use, and then no indicator is needed; it is needed only when there are two or more.

**What the code does today**

- `src/shared/panes/pane.tsx:79` draws `shadow-[inset_0_3px_0_0_var(--color-action)]` on an overlay span whenever the pane is the active one, from the desktop width up.
- It is drawn even when the pane is the only usable one (Settings has one pane; Wallets, Categories, Items, Lists and Debts have a pane 2 that is `usable={false}` until a row is chosen).
- The registry of mounted panes in `pane-moves.ts` is a plain `Map`, so nothing re-renders when the number of usable panes changes. The count has to go in `usePaneStore`.
- Transactions always has three usable panes while adding (list, grid, quick line), so it always shows the indicator.

**Decided so far**

- The top line goes. In its place: a 1px accent border on all four sides, set in about 3px.
- Only usable panes count. With fewer than two usable panes, no border is drawn.

**Open for grilling**

- The exact inset, and whether the border has rounded corners.
- Does the border cover content at the pane's edge (sticky grid head, the pane number badge shown while armed)?
- The `Active` story in `pane.stories.tsx` describes the top line and has to change.

## On Lists, the title, the tabs and the list are one pane

**The note (2026-12-25):** `/lists/people` needs to be handled differently: it has tabs, and the pane is under the tabs. Maybe the whole `/lists` page should be the pane.

**What the code does today**

- `src/features/lists/pages/lists-page.tsx` draws the title and `ListTabs` in a header that is in no pane. The tab's page (`components/list-tab.tsx`) puts pane 1 (the list) under it and pane 2 to the right. The comment at `list-tab.tsx:37` says the tab row is reached by its prefix keys or the mouse.
- So the focus indicator of pane 1 starts below the tabs, and Tab, which is kept inside a pane, never reaches the tab links.
- Categories has its Expense/Income tabs inside pane 1 (`categories-page.tsx:50`).

**Decided so far**

- Pane 1 is the whole left column: title, tabs and list. Pane 2 stays the right side. Not the whole page as one pane.

**Open for grilling**

- The header is in the parent route and the `Pane` in the child. Either the header moves into `ListTab`, or the pane moves up into `ListsPage`.
- The five tab links become five Tab stops. Categories uses radio buttons, which are one stop with Left and Right. Should Lists match?
- Changing tab unmounts pane 1 today. Where does the keyboard land after a tab change?
