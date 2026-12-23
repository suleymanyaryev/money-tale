export interface ForgiveValues {
  categoryId: string
  walletId: string
  note: string
}

export type ForgiveFormResult =
  { ok: true; draft: ForgiveValues } | { ok: false; errors: { categoryId: string } }

export const checkForgiveForm = (values: ForgiveValues): ForgiveFormResult =>
  values.categoryId
    ? { ok: true, draft: { ...values, note: values.note.trim() } }
    : { ok: false, errors: { categoryId: 'Choose a category.' } }
