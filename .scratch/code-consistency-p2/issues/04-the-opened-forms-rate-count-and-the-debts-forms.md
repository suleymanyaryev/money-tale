# 04: The opened forms: rate, Count and the debts forms

**What to build:** The forms that are opened and closed take the helper and the conventions. The rate form shows why a rate was refused (D4), and Forgive shows a missing category at its field. See "Form conventions" and "`FieldError`" in `../spec.md`.

**Blocked by:** 02

**Status:** ready-for-agent

## Acceptance criteria

- [ ] **Rate form, a refusal (D4).** A save that `src/db` refuses with "The main currency has no rate of its own." shows that sentence above Save. Today it shows "The rate could not be saved. Try again.", which stays the text for a failure with no reason.
- [ ] **Rate form, the conventions.** Save is disabled while the save's promise is open. A change of the rate or the date clears every refusal, also the one above Save. A refusal stays when the stored values change under the form (`keepErrors`), for example when today moves on at midnight. A card with no rate today keeps its form open after a save, with the fields empty again. A form opened with "Change rate" is closed by its card after a save, as today.
- [ ] **Count.** A refused count shows the reason above the buttons through `FieldError`, and the form stays open with the typed text. After a count that goes through, the form is closed by its parent, not by itself. Difference keeps `role="status"` and its look.
- [ ] **Settle and Forgive** report through the helper in their shared shell: a refusal above the buttons, small and red, and for a failure with no reason "The debt could not be forgiven. Try again." in Forgive and "The repayment could not be recorded. Try again." in Settle, as today.
- [ ] **Forgive without a category.** Open Forgive and press Enter with no category chosen. Category has a red border and the reason under it, said at once, and nothing shows above the buttons. Choosing a category clears it. Today the reason stands above the buttons and nothing clears it.
- [ ] **Forgive, clearing.** With a refusal above the buttons, choosing a category or a wallet, or typing in Note, clears it.
- [ ] **Rename profile** is closed by its parent after a save. Nothing changes on screen.
- [ ] **Unchanged:** Cancel and Escape on Count, Settle, Forgive, the rate form and the new profile. New profile is not touched.
- [ ] The rate form, Count and the debts shell hold no `instanceof IntegrityError`.
- [ ] Component tests cover the rate form's refusal and Forgive's missing category; the stories of Settle and Forgive still pass, and a `pnpm story:shot` picture of Forgive's refused category was read in both themes. The tests pass in both `pnpm test` and `pnpm test:fast`.

## Notes

- Count, Forgive, New profile and Rename profile keep `defaultValues`.
