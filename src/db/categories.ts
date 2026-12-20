import type { CategoryColor } from '@/shared/category/category-colors'
import type { CategoryIconName } from '@/shared/category/category-icons'
import { db, powerSync } from './database'
import { assertExists, assertUnique, IntegrityError, NameTakenError } from './integrity'
import type { WriteTx } from './migrations'
import type { Database } from './schema'

/** Every category, archived ones too. The tree and the colour of a child are worked out by the page. */
export const categoriesQuery = db
  .selectFrom('categories')
  .select(['id', 'name', 'kind', 'parent_id', 'icon', 'color', 'archived'])

export interface CategoryDraft {
  /** Missing for a new category. */
  id?: string
  name: string
  /** Null for a top-level category. */
  parentId: string | null
  /** Ignored for a child, which has its parent's. */
  kind: CategoryKind
  icon: CategoryIconName
  /** Ignored for a child, which is shown in its parent's. */
  color: CategoryColor
}

type CategoryRow = Database['categories']
type CategoryKind = CategoryRow['kind']

export async function saveCategory(draft: CategoryDraft) {
  const name = draft.name.trim()
  if (!name) {
    throw new IntegrityError('A category needs a name')
  }

  return powerSync.writeTransaction(async (tx) =>
    draft.id ? updateCategory(tx, draft.id, name, draft) : insertCategory(tx, name, draft),
  )
}

async function insertCategory(tx: WriteTx, name: string, draft: CategoryDraft) {
  const parent = draft.parentId ? await readParent(tx, draft.parentId) : undefined
  const kind = parent?.kind ?? draft.kind
  await assertNameFree(tx, name, { kind, parentId: draft.parentId })

  const id = crypto.randomUUID()
  const now = new Date().toISOString()
  await tx.execute(
    'INSERT INTO categories (id, name, kind, parent_id, icon, color, archived, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)',
    [id, name, kind, draft.parentId, draft.icon, parent ? null : draft.color, now, now],
  )
  return { id, kind }
}

async function updateCategory(tx: WriteTx, id: string, name: string, draft: CategoryDraft) {
  await assertExists(tx, 'categories', id)
  const row = (await tx.getOptional<CategoryRow>('SELECT * FROM categories WHERE id = ?', [id]))!
  if (row.archived) {
    throw new IntegrityError('An archived category cannot be changed. Bring it back first.')
  }

  let kind = row.kind
  if (draft.parentId && draft.parentId !== row.parent_id) {
    if (draft.parentId === id) {
      throw new IntegrityError('A category cannot be its own parent.')
    }
    const child = await tx.getOptional('SELECT id FROM categories WHERE parent_id = ? LIMIT 1', [
      id,
    ])
    if (child) {
      throw new IntegrityError(
        `“${row.name}” has categories under it. Move or merge them first to put it under another.`,
      )
    }
    const parent = await readParent(tx, draft.parentId)
    if (parent.kind !== row.kind) {
      throw new IntegrityError(
        `“${row.name}” is ${row.kind} and “${parent.name}” is ${parent.kind}. A category goes only under one of its own kind.`,
      )
    }
  } else if (!row.parent_id) {
    kind = draft.kind
  }
  await assertNameFree(tx, name, { kind, parentId: draft.parentId }, id)

  const now = new Date().toISOString()
  await tx.execute(
    'UPDATE categories SET name = ?, kind = ?, parent_id = ?, icon = ?, color = ?, updated_at = ? WHERE id = ?',
    [name, kind, draft.parentId, draft.icon, draft.parentId ? null : draft.color, now, id],
  )
  if (kind !== row.kind) {
    await tx.execute('UPDATE categories SET kind = ?, updated_at = ? WHERE parent_id = ?', [
      kind,
      now,
      id,
    ])
  }
  return { id, kind }
}

async function readParent(tx: WriteTx, id: string) {
  await assertExists(tx, 'categories', id)
  const parent = (await tx.getOptional<CategoryRow>('SELECT * FROM categories WHERE id = ?', [id]))!
  if (parent.parent_id) {
    throw new IntegrityError('A category cannot go under a category that is itself under another.')
  }
  if (parent.archived) {
    throw new IntegrityError(`“${parent.name}” is archived. Bring it back to put a category in it.`)
  }
  return parent
}

const refuse = (message: string) => (error: unknown) => {
  throw error instanceof NameTakenError ? new NameTakenError(message) : error
}

/** A name is used once under a parent, and once among the top-level categories of a kind. */
async function assertNameFree(
  tx: WriteTx,
  name: string,
  place: { kind: CategoryKind; parentId: string | null },
  exceptId?: string,
) {
  const scope: Record<string, string | null> = place.parentId
    ? { parent_id: place.parentId }
    : { parent_id: null, kind: place.kind }
  // An archived category keeps its name, and the user must be told where the clash is.
  await assertUnique(tx, 'categories', 'name', name, {
    exceptId,
    scope: { ...scope, archived: 1 },
  }).catch(refuse('An archived category here already has this name. Bring it back or use another.'))
  await assertUnique(tx, 'categories', 'name', name, { exceptId, scope }).catch(
    refuse('Another category here already has this name.'),
  )
}

/** Returns the ids it changed, so that undo can bring back exactly those. */
export async function archiveCategory(id: string) {
  return powerSync.writeTransaction(async (tx) => {
    await assertExists(tx, 'categories', id)
    const rows = await tx.getAll<{ id: string }>(
      'SELECT id FROM categories WHERE archived = 0 AND (id = ? OR parent_id = ?)',
      [id, id],
    )
    const ids = rows.map((row) => row.id)
    await setArchived(tx, ids, 1)
    return ids
  })
}

export async function unarchiveCategories(ids: string[]) {
  await powerSync.writeTransaction((tx) => setArchived(tx, ids, 0))
}

/** A group comes back with all its children, also one archived earlier on its own. */
export async function bringCategoryBack(id: string) {
  await powerSync.writeTransaction(async (tx) => {
    await assertExists(tx, 'categories', id)
    const row = (await tx.getOptional<CategoryRow>('SELECT * FROM categories WHERE id = ?', [id]))!
    if (row.parent_id) {
      const parent = (await tx.getOptional<CategoryRow>('SELECT * FROM categories WHERE id = ?', [
        row.parent_id,
      ]))!
      if (parent.archived) {
        throw new IntegrityError(
          `“${parent.name}” is archived. Bring it back to bring this category back.`,
        )
      }
    }
    const children = await tx.getAll<{ id: string }>(
      'SELECT id FROM categories WHERE parent_id = ?',
      [id],
    )
    await setArchived(tx, [id, ...children.map((child) => child.id)], 0)
  })
}

async function setArchived(tx: WriteTx, ids: string[], archived: 0 | 1) {
  const now = new Date().toISOString()
  for (const id of ids) {
    await tx.execute('UPDATE categories SET archived = ?, updated_at = ? WHERE id = ?', [
      archived,
      now,
      id,
    ])
  }
}
