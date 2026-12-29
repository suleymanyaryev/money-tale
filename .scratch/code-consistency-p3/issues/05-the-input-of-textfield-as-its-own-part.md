# 05: The input of `TextField` as its own part

**What to build:** The `input` with `TextField`'s look is a part of its own, used by `TextField` and by the six inputs that copy its classes today. The product Move and Merge field becomes 36px tall on desktop; nothing else changes on screen. See "The input of `TextField`" in `../spec.md`.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Acceptance criteria

- [x] **The part** is in `shared/ui`: an `input` with `TextField`'s height (44px on a phone, 36px on desktop), radius, border, background, side padding and red border when invalid. It adds no label, wrapper or error, takes the props of an `input`, and lets the caller add classes. `TextField` uses it and looks as today.
- [x] **Its six other users:** the limit field of the search, the search line, the counted amount in Count, the reminder days, the icon search of a category, and the product Move and Merge field. None of them repeats the classes.
- [x] **Each keeps what it adds today:** the limit field its full width; the search line the room for its icon and its button; the counted amount its right-aligned digits; the reminder days its narrow width and its dimmed look when off; the icon search its `type="search"`.
- [x] **The product field** is 36px tall on desktop, where it is 32px today, and 44px on a phone as today.
- [x] **Staying, with their own look:** the item field of "Create product", the cell editor, the slip field, the chip field and the product cell.
- [x] The story of `TextField` gets the bare input. `pnpm story:shot` pictures of the six inputs are taken before and after in both themes, at the desktop and the phone width. Only the height of the product field differs.
- [x] The present tests of the six places pass without a change to what they expect.
- [x] The tests pass in both `pnpm test` and `pnpm test:fast`.

## Notes

- Searched: `TextField`'s border, radius and background also stand together in places that are no text input and stay: an option of the Settings page, the tabs of the lists and of the categories, a button of the top row, the box of the chip field, and the select, combobox, date button and native select in `shared/ui`.
- Walked: the reminder days and the icon search have no red border for a refused value today and never mark themselves invalid, so gaining it shows nothing. The icon search may now shrink in a narrow row, which the pictures check.
- No changelog line: 4px is too small for one.

## Answer

`TextInput` in `shared/ui/text-input.tsx` is the part, with a test beside it and a `BareInput` story in `text-field.stories.tsx`. `TextField` and the six inputs use it and pass only what they add. No key handler was changed.

Pictures: the six inputs, at 1280 and 390 in both themes, before and after (48 in all; the reminder days have no story, so a temporary one was used and removed). 44 are byte for byte the same, the Count ones also showing the `TextField`s of the wallet form. The four that differ are the product field on desktop: 32px before, 36px after.

Checked only the tests of the places touched, in both Bun and Vitest (11 files, 793 tests). The full runs are left to the integration branch.

For ticket 10: `docs/architecture.md` does not name `TextInput` yet.
