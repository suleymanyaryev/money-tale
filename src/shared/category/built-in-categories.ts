/** Rows with fixed ids, inserted by a migration. The app knows each by its id, never by its name. */
export const builtInCategories = [
  { id: 'transfer', name: 'Transfer' },
  { id: 'commission', name: 'Commission' },
] as const

export const isBuiltInCategory = (id: string) =>
  builtInCategories.some((category) => category.id === id)
