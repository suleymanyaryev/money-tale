# 03: "Create unit" under a product's unit cell

**What to build:** When the "Usual unit and size" cell of a product names a counted unit that doesn't exist, the reason under the cell comes with a "Create unit “bottle”" button. It makes the unit and saves the cell. Today such a unit can only be made on Transactions. See "Create unit" in `../spec.md` (stories 39-45).

**Blocked by:** None (can start immediately)

**Status:** resolved

## Acceptance criteria

- [x] **The offer.** With no unit `bottle`: type `bottle (0.5 l)` in the unit cell of a product, Enter. The cell keeps the text and shows its reason as now, and under it the button "Create unit “bottle”".
- [x] **Pressing it** adds the counted unit with the existing write, then saves the cell again. The product now has the unit bottle and the size 0.5 l, and the reason and the button are gone.
- [x] **By keyboard.** Tab from the cell reaches the button and Enter presses it. It has no prefix key. After it the keyboard is not lost: it is in the cell or on what follows it.
- [x] **Leaving the cell** to reach the button saves it again, as every blur does. The button is still there after that.
- [x] **A unit with no size.** `bottle` alone offers the same button and saves the unit with no size.
- [x] **The size's unit is missing.** `pack (40 item)` with a unit `pack` and no `item` offers "Create unit “item”".
- [x] **Both are missing.** `pack (40 item)` with neither offers "Create unit “pack”" first. Pressing it adds pack, the cell is blocked again, and it now offers "Create unit “item”". Pressing that saves the cell.
- [x] **Two writes.** Adding the unit and saving the cell are separate. When the second is blocked the unit stays.
- [x] **No button** when the name can't be a unit by the existing rule for a unit's name, such as `bot:le`. The reason shows alone.
- [x] **No button** for the other reasons of the cell: a text that is not a unit (`two words`, `3kg`), a size on a measure (`kg (3 l)`), a size with no unit of its own, a missing bracket.
- [x] **Reading the cell** stays a pure function in the feature's `logic`. For a missing unit it also gives that unit's name, for the unit before the brackets and for the one inside them.
- [x] **Editing the text or Escape** removes the reason and the button, as it removes the reason now.
- [x] **When adding the unit is blocked** (another tab made it a moment ago, say), the reason of that shows under the cell and nothing else happens.
- [x] **The new unit** shows in the Units tab of Lists and in the suggestions on Transactions with no further change, since both read live.
- [x] **The comment** on the add of a unit, which says it is made only by "Create unit ..." in the suggestions, is corrected.
- [x] **Like before:** an empty text clears the unit and size; a known unit saves at once; the name cell; Move, Merge and Delete.
- [x] **Tests.**
  - Unit: the reading of the cell gives the missing name in the three cases, and none for the other reasons and for a name that can't be a unit.
  - The Items page: each criterion above, by keyboard and by click.
  - Real SQLite: adding a unit and then saving a product's unit and size with it.
- [x] **Stories and pictures.** A product row has a story of the blocked unit cell with the button, also at phone width. Its `pnpm story:shot` pictures are read in both themes.
- [x] The tests pass in both `pnpm test` and `pnpm test:fast` for the files this ticket touches.

## Notes

- Walked: the reading of the cell gives the reason "no unit" for an unknown unit before the brackets, and `no unit “x”` for one inside them. Neither says which name in a way the cell can use.
- Walked: the cell takes a save that gives back only a reason, and draws that reason under the input. It needs a way to draw the button with it.
- Walked: the pattern of the cell lets `:` and `;` into a unit's name, and the rule for a unit's name does not. That is the "can't be a unit" case. Two words or a leading digit already fail the pattern with "not a unit, such as pack (3 kg)".
- Walked: adding a unit checks its name and that it is free, in one write.
- The existing short reasons of the cell keep their wording. The button's text is a label, so it takes no full stop.
- This ticket touches the product cell and row. Ticket 02 adds a row beside them, so merge 02 after this one or expect a small conflict.
- No changelog line: this is a spec's ticket.

## Answer

A missing counted unit in a product's unit cell now comes with "Create unit “bottle”" under its reason. It adds the unit, saves the cell again, and offers the next missing unit if there is one.

- After a press the keyboard goes back to the cell. While a second unit is offered it stays on the button, so Enter makes that one too.
- **The new unit in Lists and on Transactions** was seen later, in ticket 04, in the built app in Chrome and WebKit: `bottle` is in the Units tab, also in a second tab that was not refreshed, and typing `bot` on Transactions suggests it.
- **Extra:** an answer about a text that was edited meanwhile is dropped. Without this an old "Create unit" could come back under a new text.

### For agents

- `ProductCell`'s `onSave` gives back nothing, a reason, or `{ reason, label, fix }`. `fix` returns the same kind of answer. A cell that only gives a reason works as before.
- `readUsualUnit` gives `missing`, and `readSize` in `shared/quantity` gives `noUnit`, the typed name.
- `saveUsual` in `product-row.tsx` hands the units it just made to the next save, since the live query answers later.
- The page's tests are in `pages/create-unit.test.tsx`.
