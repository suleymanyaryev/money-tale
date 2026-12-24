# 11: The slip saves itself

**What to build:** every field of the **Slip** saves, refuses and shows its reason as before. In the code, the slip has a save function of its own, and saving a cell only asks whether the row is saved.

Spec: `../spec.md` ("The slip"; user stories 31 and 39).

**Blocked by:** 04 (Editing a new grid row while it is being saved)

**Pull request:** F

**Status:** resolved

- [x] The **Header** fields and the discount of the whole receipt are saved by a function of the slip, not by the saving of a row
- [x] Typed text is still read by the function that the grid and the details use
- [x] Saving a cell has two outcomes: change a saved transaction, or fill a new row
- [x] New rows and quick lines still wait for a change of the header that is under way, and follow it
- [x] Alt+[ and Alt+] step the date, also while its field is being edited, and a refused step leaves its day in the field
- [x] An emptied discount field only loses what it refused
- [x] The expectations of the existing page tests are unchanged, and `pnpm build && pnpm e2e` passes
- [x] `pnpm check` passes

## Comments

- The slip saves through `utils/edit-slip.ts`: `editSlip` for its fields, and `stepReceiptDate`, which moved there from `edit-cell.ts`. It still holds its keep in `useGrid`'s `keeping`, which Alt+R and leaving the entering place wait for, and each keep waits for the slip's keep before it.
- The slip calls neither `clearReplaced` nor `forgetRefusedMore`, and needs neither: the only refused value they could clear for a slip field is that field's own.
