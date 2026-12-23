/** Rows with fixed ids, inserted by a migration. The app knows each by its id, never by its name. */
export const transferCategory = { id: 'transfer', name: 'Transfer' } as const
export const commissionCategory = { id: 'commission', name: 'Commission' } as const
export const debtCategory = { id: 'debt', name: 'Debt' } as const
export const correctionCategory = { id: 'correction', name: 'Correction' } as const
export const builtInCategories = [
  transferCategory,
  commissionCategory,
  debtCategory,
  correctionCategory,
]

export const isBuiltInCategory = (id: string) =>
  builtInCategories.some((category) => category.id === id)
