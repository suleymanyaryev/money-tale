# 21: A name with a semicolon is read as the note in a folded More

**Type:** task

**Category:** bug

**Status:** parked

Parked on 2027-01-02, in GitHub #131: it needs a name with `;` in it. Back when someone has such a name.

**Blocked by:** None

Found by the review of `.scratch/grid-columns-in-a-narrow-window/issues/01-…` on 2026-12-26.

**What happens:** In a narrow window, take a row with the tag `x;y` and the note `N`, open More, add `?` before the note and press Enter. The row loses the tag `x;y`, gets a new tag `x`, its note becomes `y ? ; N`, and it is not marked to finish. Nothing is refused and no message says so. A person `Ann;Co` on a receipt line does the same in the narrowest grid.

**What the code does today**

- A folded More writes `#x;y ; N` and reads it back. The note starts at the first `;`, also one inside a name (`readMore` in `logic/cell-value.ts` and in `logic/transfer-cells.ts`).
- By reading only: an event did the same before tags and people folded.
- The quick line splits at every `;` too (`wordsOf` in `logic/read-pieces.ts`), so such a name cannot be typed there. The Tags cell refuses it with "Only # tags go here.", so nothing is lost there.
- A name can be given a `;` where it is added or renamed. `_` is refused there.

**Open**

- Whether a name may hold `;` at all. Refusing it, as `_` is, is the smallest fix, but leaves the names that already have one. The other way is that the note starts only at a `;` with a space or the start of the text before it.
