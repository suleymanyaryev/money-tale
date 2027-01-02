# 30: The palette forgets the product row

**Type:** task

**Category:** bug

**Status:** needs-triage

**GitHub:** #130

**Blocked by:** None

With the cursor in a product row on the Items page, the keys for Merge and Delete act on the product. The command palette, opened from the same row, seems to offer "Merge item" and "Delete item" instead.

Found while building the price history, by reading the code. Nobody has tried it in the app yet, so do that first.

## For agents

- The palette takes the focus, and a product row clears `useFocusedProduct` when it loses it.
- "Price history" had the same fault. It now remembers what had the keyboard before the palette opened: see `src/features/items/commands.ts`.
