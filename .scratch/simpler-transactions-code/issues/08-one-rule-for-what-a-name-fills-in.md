# 08: One rule for what a name fills in

**What to build:** picking an **Item** or a **Product** fills in the same category, unit and size as today, in every place. The rule is written once instead of three times.

Spec: `../spec.md` ("One fill rule"; user stories 25 to 27 and 35).

**Blocked by:** 03 (A product learns only a typed unit)

**Pull request:** D

**Status:** resolved

- [x] One pure function gives the category, unit and size for an item or a product, with the source of each
- [x] The quick line, a pick in the grid or the details, and a quantity typed in a cell use it. Each keeps only its own rule of when to fill
- [x] A saved transaction never gets a category filled in
- [x] Nothing archived is filled in
- [x] "Reads as" names the same sources as before
- [x] The expectations of the existing tests of the quick line and of cells are unchanged
- [x] `pnpm check` passes

## Comments

The rule is `filledByName` in `logic/filled-by-name.ts`, which also holds `LastUsed`. The suggestions list still reads an item's last unit by itself, only to show it beside the name.
