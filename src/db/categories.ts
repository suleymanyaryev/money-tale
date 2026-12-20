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
  await assertNameFree(tx, name, { kind: row.kind, parentId: row.parent_id }, id)

  await tx.execute(
    'UPDATE categories SET name = ?, icon = ?, color = ?, updated_at = ? WHERE id = ?',
    [name, draft.icon, row.parent_id ? null : draft.color, new Date().toISOString(), id],
  )
  return { id, kind: row.kind }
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

async function readActive(tx: WriteTx, id: string) {
  await assertExists(tx, 'categories', id)
  const row = (await tx.getOptional<CategoryRow>('SELECT * FROM categories WHERE id = ?', [id]))!
  if (row.archived) {
    throw new IntegrityError(`“${row.name}” is archived. Bring it back first.`)
  }
  return row
}

async function assertNoChildren(tx: WriteTx, row: CategoryRow, advice: string) {
  const child = await tx.getOptional('SELECT id FROM categories WHERE parent_id = ?', [row.id])
  if (child) {
    throw new IntegrityError(`“${row.name}” has children. ${advice}`)
  }
}

/** The removed row, so that `restoreCategory` can put it back. */
export async function mergeCategory(mergedId: string, keepId: string) {
  return powerSync.writeTransaction(async (tx) => {
    const removed = await readActive(tx, mergedId)
    const kept = await readActive(tx, keepId)
    if (removed.id === kept.id) {
      throw new IntegrityError('A category cannot be merged into itself.')
    }
    if (removed.kind !== kept.kind) {
      throw new IntegrityError('Only categories of the same kind can be merged.')
    }
    await assertNoChildren(tx, removed, 'Move or merge its children first.')
    await tx.execute('DELETE FROM categories WHERE id = ?', [removed.id])
    return removed
  })
}

export async function deleteCategory(id: string) {
  return powerSync.writeTransaction(async (tx) => {
    await assertExists(tx, 'categories', id)
    const row = (await tx.getOptional<CategoryRow>('SELECT * FROM categories WHERE id = ?', [id]))!
    await assertNoChildren(tx, row, 'Move or delete its children first.')
    await tx.execute('DELETE FROM categories WHERE id = ?', [id])
    return row
  })
}

/** Puts back a row that `deleteCategory` or `mergeCategory` returned, unless the tree has changed under it. */
export async function restoreCategory(row: CategoryRow) {
  await powerSync.writeTransaction(async (tx) => {
    if (row.parent_id) {
      const parent = await readParent(tx, row.parent_id)
      if (parent.kind !== row.kind) {
        throw new IntegrityError(`“${parent.name}” is of another kind now.`)
      }
    }
    await assertNameFree(tx, row.name, { kind: row.kind, parentId: row.parent_id }, row.id)
    await tx.execute(
      'INSERT INTO categories (id, name, kind, parent_id, icon, color, archived, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        row.id,
        row.name,
        row.kind,
        row.parent_id,
        row.icon,
        row.color,
        row.archived,
        row.created_at,
        row.updated_at,
      ],
    )
  })
}
