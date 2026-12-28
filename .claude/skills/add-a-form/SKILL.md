---
name: add-a-form
description: Add a form with a Save button. Use when adding such a form, or a field to one, for the reference form to copy and the tests it needs.
---

1. **Read** "Forms" and "Failed writes" in `docs/architecture.md`.

2. **Copy the reference** of your kind:
   - The form is the pane: `src/features/wallets/components/wallet-form.tsx`.
   - The form is opened and closed: `src/features/debts/components/settle-form.tsx`, with its shell `debt-form.tsx` for Cancel, Escape, the save and Save, and `person-debts.tsx` for closing it.

3. **Test the form with a save that fails**, as `src/features/wallets/components/wallet-pane.test.tsx` does. Check what the user reads, not which helper was called:
   - each refusal shows at its place, with the typed text kept
   - a failure with no reason shows the form's sentence
   - typing in a field, or picking in a select, clears every refusal
   - Save does nothing while the save's promise is open
   - the focus is still on Save after a save by keyboard. A test DOM cannot show this, so check it in a real browser: in a story, as `Refused` in `src/features/debts/components/forgive-form.stories.tsx` does, or in an e2e step, as `e2e/wallets.test.ts` does

Done when every bullet of "Forms" holds for the form and each of the tests passes.
