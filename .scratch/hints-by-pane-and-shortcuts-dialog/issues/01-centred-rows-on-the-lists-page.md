# 01: Centred rows on the Lists page

**What to build:** On every tab of the Lists page (People, Events, Tags, Shops, Units) the name, "Built in" and the count of a row sit in the vertical middle of the row, as the rows of wallets, people on Debts, categories and items do. Today they sit at the top, because the row lines its content up by baseline inside a row that is taller than the text.

Spec: `.scratch/hints-by-pane-and-shortcuts-dialog/spec.md` (Lists rows; user story 59; scenario 11).

Alignment cannot be read in a unit test. The entry list gets a story with a row that has a count only and a row that is built in, and the result is checked by picture with `pnpm story:shot` in both themes.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] On each of the five tabs, the name and the count of a row are centred in the height of the row.
- [x] On Units, "Built in" of a measure is centred in the same way, between the name and the count.
- [x] The text of a row is unchanged: the marker and the name, then "Built in" where it applies, then the count.
- [x] The entry list has a story, and its light and dark pictures show centred rows.

## Answer

The rows of the entry list, which all five tabs share, are centred. The entry list has a story, and its light and dark pictures show centred rows.
