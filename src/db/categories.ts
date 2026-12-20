import { db } from './database'

/** Every category, archived ones too. The tree and the colour of a child are worked out by the page. */
export const categoriesQuery = db
  .selectFrom('categories')
  .select(['id', 'name', 'kind', 'parent_id', 'icon', 'color', 'archived'])
