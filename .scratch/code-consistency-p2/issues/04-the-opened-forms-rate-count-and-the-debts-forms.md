# 04: The opened forms: rate, Count and the debts forms

**What to build:** The forms that are opened and closed take the helper and the conventions. The rate form shows why a rate was refused (D4), and Forgive shows a missing category at its field. See "Form conventions" and "`FieldError`" in `../spec.md`.

**Blocked by:** 02

**Status:** resolved

## Acceptance criteria

- [x] **Rate form, a refusal (D4).** A save that `src/db` refuses with "The main currency has no rate of its own." shows that sentence above Save. Today it shows "The rate could not be saved. Try again.", which stays the text for a failure with no reason.
- [x] **Rate form, the conventions.** Save is disabled while the save's promise is open. A change of the rate or the date clears every refusal, also the one above Save. A refusal stays when the stored values change under the form (`keepErrors`), for example when today moves on at midnight. A card with no rate today keeps its form open after a save, with the fields empty again. A form opened with "Change rate" is closed by its card after a save, as today.
- [x] **Count.** A refused count shows the reason above the buttons through `FieldError`, and the form stays open with the typed text. After a count that goes through, the form is closed by its parent, not by itself. Difference keeps `role="status"` and its look.
- [x] **Settle and Forgive** report through the helper in their shared shell: a refusal above the buttons, small and red, and for a failure with no reason "The debt could not be forgiven. Try again." in Forgive and "The repayment could not be recorded. Try again." in Settle, as today.
- [x] **Forgive without a category.** Open Forgive and press Enter with no category chosen. Category has a red border and the reason under it, said at once, and nothing shows above the buttons. Choosing a category clears it. Today the reason stands above the buttons and nothing clears it.
- [x] **Forgive, clearing.** With a refusal above the buttons, choosing a category or a wallet, or typing in Note, clears it.
- [x] **Rename profile** is closed by its parent after a save. Nothing changes on screen.
- [x] **Unchanged:** Cancel and Escape on Count, Settle, Forgive and the new profile, and Cancel alone on the rate form. New profile is not touched.
- [x] The rate form, Count and the debts shell hold no `instanceof IntegrityError`.
- [x] Component tests cover the rate form's refusal and Forgive's missing category; the stories of Settle and Forgive still pass, and a `pnpm story:shot` picture of Forgive's refused category was read in both themes. The tests pass in both `pnpm test` and `pnpm test:fast`.

## Notes

- Count, Forgive, New profile and Rename profile keep `defaultValues`.

## Answer

The rate form, Count and the debts shell save through `saveForm`, with `busy` on their button.

The rate form's message is between the date and Save on a phone, and above the row of fields where Save is beside them. It was below everything. The user agreed to that place. The rate form never had Escape; the spec and this ticket listed it by mistake and are corrected.

Forgive's two columns are aligned to the top, so Wallet does not move when Category has a reason. `aria-invalid` is no longer a prop of the selects.
