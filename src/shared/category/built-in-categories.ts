/** Rows with fixed ids, inserted by a migration. The app knows each by its id, never by its name. */
export const transferCategory = { id: 'transfer', name: 'Transfer' } as const
export const commissionCategory = { id: 'commission', name: 'Commission' } as const
export const builtInCategories = [transferCategory, commissionCategory]

export const isBuiltInCategory = (id: string) =>
  builtInCategories.some((category) => category.id === id)
