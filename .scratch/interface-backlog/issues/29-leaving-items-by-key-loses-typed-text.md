# 29: Leaving Items by key loses typed text

**Type:** task

**Category:** bug

**Status:** needs-triage

**GitHub:** #128

**Blocked by:** None

Type in a product cell on the Items page, and before saving press a key that opens another page, such as `Ctrl+B`, then `T`. The text is gone. A click on another page saves it.

Found while building the price history, by trying it in the app. `prefix h`, `prefix t` and `prefix w` all do it, so it isn't about one key.

## For agents

- A click leaves the cell first, and the cell saves when it loses the focus. A key opens the page with the focus still in the cell.
- The item's own fields (such as Name) lose their text both ways. Decide whether that is part of this.
