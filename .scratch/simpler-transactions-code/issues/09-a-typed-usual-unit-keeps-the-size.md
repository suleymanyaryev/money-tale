# 09: A typed usual unit keeps the product's size

**What to build:** `persil 3kg x1 pack 185` keeps the size of the product, so I see its last price. Today, typing the unit drops the size.

Spec: `../spec.md` ("One fill rule", "Size with a typed unit"; user stories 21 to 24).

**Blocked by:** 08 (One rule for what a name fills in)

**Pull request:** D

**Status:** resolved

- [x] In the quick line, a typed unit that is the product's usual one gets the product's usual **Size**, and the last price hint shows
- [x] A typed size wins, and another unit than the usual one gets no size
- [x] The first quantity typed in a row of the grid or the details follows the same rule
- [x] Editing a quantity that is there never fills a size, so a size can be removed
- [x] A size filled in this way changes nothing on the product
- [x] The existing expectation that a typed usual unit gets no size is changed on purpose. No other is
- [x] The product rules say this
- [x] It is a commit of its own
- [x] `pnpm check` passes

## Comments

The rule is `usualSize` in `logic/filled-by-name.ts`. A size taken this way shows in "Reads as" as "typed, usual size", from `sizeSource` of the quick line's reading, which the split of the reader has to carry with the other sources.

A product learns only while it has no usual unit, and a size is taken only from a product that has one, so nothing changed in the database.
