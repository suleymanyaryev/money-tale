# 04: Controls: selects, calendar, scrollbars and focus outlines

**Type:** grilling; the focus outlines part is a task that first needs a pass in the browser

**Status:** needs-triage

**Blocked by:** None

Shared primitives. Selects, calendar and scrollbars share one rule: ours from the desktop width up, the native ones on phones. 05 and 06 use the calendar and the select, so this goes early.

## Selects are Base UI, not the browser's

**The note (2026-12-25):** No native browser select boxes anywhere. Use the Base UI ones, which do more and are easier to use.

**What the code does today**

- `@base-ui/react` 1.9 is installed and has `select` and `combobox`. It is used so far in the command palette and the restore dialog.
- `src/shared/ui/select.tsx` wraps a native `<select>` and is used through `register` of react-hook-form in: `settle-form`, `forgive-form` (2), `entry-action-bar`, `change-form` (2), `item-pane`, `item-action-bar`, `category-action-bar`, `category-form`, `wallet-form`.
- Two raw selects: `list-header.tsx` (see 06) and `batch-cards.tsx` (goes in 05).

**Decided so far**

- Base UI from the desktop width up. Below it the native select stays, because a phone opens its own picker.

**Open for grilling**

- Select or Combobox (with typing to filter) for long lists such as categories, items and currencies?
- One component that draws native or Base UI by width, and how it works with `register` (a native select is uncontrolled; Base UI needs a hidden input or a controller).
- Keys inside a pane: Tab is kept in the pane, Esc often means "back", and the prefix must still arm while a popup is open.
- Stories for the new primitive in both themes, with the accessibility checks.

## Dates are picked in our own calendar

**The note (2026-12-25):** No native date pickers anywhere.

**What the code does today**

- Native `type="date"` inputs: `settle-form.tsx:79`, `rate-form.tsx:78`, `entry-pane.tsx:98` and `:101` (an event's start and end), `batch-cards.tsx:73`.
- Base UI 1.9 has no calendar or date picker.
- Dates are `YYYY-MM-DD` text throughout (`shared/date/calendar-date.ts`).

**Decided so far**

- `react-day-picker` inside a Base UI popover.
- From the desktop width up; the native input stays on phones.

**Open for grilling**

- Can the date still be typed, and in which form?
- The first day of the week and the language of month names.
- An event has a start and an end: two pickers or one range?
- Keys inside the calendar against the keys of the pane.
- It is a new dependency: check its size and that it works offline in the build.

## Scrollbars are thin and show only on hover or while scrolling

**The note (2026-12-25):** The browser's scrollbars look too rough. Add a library that shows the scrollbar only when the container is hovered or scrolled.

**What the code does today**

- About 20 places scroll with `overflow-auto` or `overflow-y-auto`: the sidebar, each page's panes, the grid, the list, the popovers, the palette.
- Base UI's `scroll-area` is installed already and marks hovering and scrolling, so no new library is needed.
- The transactions list is scrolled by code (`hooks/use-list-scroll.ts`), and the grid scrolls the selected cell into view. Both would have to point at the scroll area's viewport.
- The grid head is `sticky` inside its scrolling area.

**Decided so far**

- Base UI `scroll-area`, from the desktop width up. Phones keep the native scrolling.

**Open for grilling**

- One shared component in `src/shared/ui` with a story, used everywhere, or only in the big panes?
- Is plain CSS (`scrollbar-width: thin` with a colour that shows on hover) enough for the small places?
- The textarea of the quick line scrolls too.

## Focus outlines follow the rounded corners and are not cut

**The note (2026-12-25):** Focus outlines do not respect the border radius and are being clipped. Check all places and fix it.

**What the code does today**

- `src/styles.css:46`: every `:focus-visible` gets a 2px outline, 1px out.
- Rows inside a rounded card use `-outline-offset-2`, a square outline drawn inside the row. The card is `overflow-hidden rounded-xl`, so the first and last row lose their outer corners. Found in: `day-card.tsx`, `wallet-list.tsx`, `people-list.tsx`, `entry-list.tsx`, `item-list.tsx`, `category-list.tsx`, `built-in-categories.tsx`, `currency-options.tsx`, and the suggestion popover.
- An outline 1px outside a control that touches the edge of a scrolling area is cut by that area.

**Not done yet**

- This list is from reading the code. Nobody has tabbed through every page in the browser, in both themes, to find the rest.

**Open**

- Round the first and last row to the card's inner radius, or draw the focus another way (an inset ring)?
- Whether the fix is one rule or per component.
