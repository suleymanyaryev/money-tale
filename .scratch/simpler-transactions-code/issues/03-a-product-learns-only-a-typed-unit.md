# 03: A product learns only a typed unit

**What to build:** a **Product** with no usual **Unit** takes one only from a line where I typed it. Today, on a saved transaction, a unit that was only filled in from the item becomes the product's usual one.

Spec: `../spec.md` (The four bugs, "Usual unit"; user stories 7 and 8).

**Blocked by:** None (can start immediately)

**Pull request:** A

**Status:** resolved

- [x] On a saved row with a product with no usual unit, a quantity and no unit, typing the name of the product's item fills in the item's last unit, and the product still has no usual unit. The test fails before the fix
- [x] A unit typed on a saved row is still learned with its **Size** by a product that has none
- [x] A unit that a product already has is never replaced, as today
- [x] Adding a line behaves as before
- [x] `pnpm check` passes
