import { sql } from 'kysely'
import { builtInCategories, isBuiltInCategory } from '@/shared/category/built-in-categories'
import type { CategoryColor } from '@/shared/category/category-colors'
import type { CategoryIconName } from '@/shared/category/category-icons'
import { db, powerSync } from './database'
import { assertExists, assertUnique } from './integrity'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import type { WriteTx } from './migrations'
import type { Database } from './schema'

/** Every category, archived and built-in ones too. The tree and the colour of a child are worked out by the page. */
export const categoriesQuery = db
  .selectFrom('categories')
  .select(['id', 'name', 'kind', 'parent_id as parentId', 'icon', 'color', 'archived'])

/** One row, for `whyNotDelete`: whether a transaction has this category. */
export const categoryUsesQuery = (id: string) =>
  db.selectNoFrom(
    sql<number>`EXISTS (SELECT 1 FROM transactions WHERE category_id = ${id})`.as(
      'hasTransactions',
    ),
  )

export interface CategoryDraft {
  /** Missing for a new category. */
  id?: string
  name: string
  /** Null for a top-level category. */
  parentId: string | null
  /** Ignored for a child, which has its parent's. */
  kind: CategoryKind
  icon: CategoryIconName
  /**
   * Ignored for a child, which is shown in its parent's. Null for a child that becomes top-level
   * takes the colour its old parent had.
   */
  color: CategoryColor | null
}

type StoredCategory = Database['categories']
type CategoryKind = NonNullable<StoredCategory['kind']>
/** One the user manages, so not a built-in one. */
type CategoryRow = StoredCategory & { kind: CategoryKind }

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
  assertNotReserved(name)
  const kind = parent?.kind ?? draft.kind
  await assertCategoryNameFree(tx, name, { kind, parentId: draft.parentId })

  if (!parent && !draft.color) {
    throw new IntegrityError('A top-level category needs a colour.')
  }

  const id = crypto.randomUUID()
  const now = new Date().toISOString()
  await insertRow(tx, {
    id,
    name,
    kind,
    parent_id: draft.parentId,
    icon: draft.icon,
    color: parent ? null : draft.color,
    archived: 0,
    created_at: now,
    updated_at: now,
  })
  return { id, kind }
}

async function updateCategory(tx: WriteTx, id: string, name: string, draft: CategoryDraft) {
  const row = await readCategory(tx, id)
  if (row.archived) {
    throw new IntegrityError('An archived category cannot be changed. Bring it back first.')
  }
  // A name from before the app had its own is kept.
  if (name.toLowerCase() !== row.name.toLowerCase()) {
    assertNotReserved(name)
  }

  let kind = row.kind
  if (draft.parentId && draft.parentId !== row.parent_id) {
    if (draft.parentId === id) {
      throw new IntegrityError('A category cannot be its own parent.')
    }
    await assertNoChildren(tx, row, 'Move or merge them first to put it under another.')
    const parent = await readParent(tx, draft.parentId)
    if (parent.kind !== row.kind) {
      throw new IntegrityError(
        `“${row.name}” is ${row.kind} and “${parent.name}” is ${parent.kind}. A category goes only under one of its own kind.`,
      )
    }
  } else if (!row.parent_id) {
    kind = draft.kind
  }
  if (kind !== row.kind) {
    await assertNoTransactions(
      tx,
      [id, ...(await childIds(tx, id))],
      `“${row.name}” or a category under it has transactions. Its kind is locked.`,
    )
  }
  await assertCategoryNameFree(tx, name, { kind, parentId: draft.parentId }, id)

  let color: CategoryColor | null = null
  if (!draft.parentId) {
    const oldParent = row.parent_id ? await readCategory(tx, row.parent_id) : undefined
    color = draft.color ?? row.color ?? oldParent?.color ?? null
  }

  const now = new Date().toISOString()
  await tx.execute(
    'UPDATE categories SET name = ?, kind = ?, parent_id = ?, icon = ?, color = ?, updated_at = ? WHERE id = ?',
    [name, kind, draft.parentId, draft.icon, color, now, id],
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

async function readCategory(tx: WriteTx, id: string, subject?: string) {
  await assertExists(tx, 'categories', id, subject)
  const row = (await tx.getOptional<StoredCategory>('SELECT * FROM categories WHERE id = ?', [id]))!
  if (!isOfUser(row)) {
    throw new IntegrityError(
      `“${row.name}” is built in. It cannot be changed, merged, archived or deleted, or hold other categories.`,
    )
  }
  return row
}

const isOfUser = (row: StoredCategory): row is CategoryRow => !isBuiltInCategory(row.id)

async function readParent(tx: WriteTx, id: string) {
  const parent = await readCategory(tx, id, 'The parent')
  if (parent.parent_id) {
    throw new IntegrityError('A category cannot go under a category that is itself under another.')
  }
  if (parent.archived) {
    throw new IntegrityError(`“${parent.name}” is archived. Bring it back to put a category in it.`)
  }
  return parent
}

const sayNameTaken = (message: string) => (error: unknown) => {
  throw error instanceof NameTakenError ? new NameTakenError(message) : error
}

const isReserved = (name: string) =>
  builtInCategories.some((category) => category.name.toLowerCase() === name.toLowerCase())

/** A top-level category of a shared name is typed by its kind, as /income/Other. */
const kindWords = new Set(['expense', 'income'])

function assertNotReserved(name: string) {
  if (isReserved(name)) {
    throw new NameTakenError('A built-in category has this name. Use another.')
  }
  // A typed line tells categories of one name apart by a path, such as /Food/Other.
  if (name.includes('/')) {
    throw new IntegrityError('A category name cannot have / in it.')
  }
  if (kindWords.has(name.toLowerCase())) {
    throw new IntegrityError('A category cannot be named Expense or Income. Use another.')
  }
}

/** A name is used once under a parent, and once among the top-level categories of a kind. */
async function assertCategoryNameFree(
  tx: WriteTx,
  name: string,
  place: { kind: CategoryKind; parentId: string | null },
  exceptId?: string,
) {
  // Only a category from before the built-in ones gets here with such a name. Theirs is no clash.
  if (isReserved(name)) {
    return
  }
  const sameGroup: Record<string, string | null> = place.parentId
    ? { parent_id: place.parentId }
    : { parent_id: null, kind: place.kind }
  // An archived category keeps its name, and the user must be told where the clash is.
  await assertUnique(tx, 'categories', 'name', name, {
    exceptId,
    scope: { ...sameGroup, archived: 1 },
  }).catch(
    sayNameTaken('An archived category here already has this name. Bring it back or use another.'),
  )
  await assertUnique(tx, 'categories', 'name', name, { exceptId, scope: sameGroup }).catch(
    sayNameTaken('Another category here already has this name.'),
  )
}

/** Returns the ids it changed, so that undo can bring back exactly those. */
export async function archiveCategory(id: string) {
  return powerSync.writeTransaction(async (tx) => {
    await readCategory(tx, id)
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
  await powerSync.writeTransaction(async (tx) => {
    for (const id of ids) {
      const row = await tx.getOptional<CategoryRow>('SELECT * FROM categories WHERE id = ?', [id])
      // A parent archived in the same step comes back in this one.
      if (row && !ids.includes(row.parent_id ?? '')) {
        await assertParentActive(tx, row)
      }
    }
    await setArchived(tx, ids, 0)
  })
}

/** A group comes back with all its children, also one archived earlier on its own. */
export async function bringCategoryBack(id: string) {
  await powerSync.writeTransaction(async (tx) => {
    await assertParentActive(tx, await readCategory(tx, id))
    const children = await tx.getAll<{ id: string }>(
      'SELECT id FROM categories WHERE parent_id = ?',
      [id],
    )
    await setArchived(tx, [id, ...children.map((child) => child.id)], 0)
  })
}

async function assertParentActive(tx: WriteTx, row: CategoryRow) {
  if (!row.parent_id) {
    return
  }
  const parent = await readCategory(tx, row.parent_id, 'The parent')
  if (parent.archived) {
    throw new IntegrityError(
      `“${parent.name}” is archived. Bring it back to bring this category back.`,
    )
  }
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

async function readActive(tx: WriteTx, id: string) {
  const row = await readCategory(tx, id)
  if (row.archived) {
    throw new IntegrityError(`“${row.name}” is archived. Bring it back first.`)
  }
  return row
}

async function childIds(tx: WriteTx, id: string) {
  const children = await tx.getAll<{ id: string }>(
    'SELECT id FROM categories WHERE parent_id = ?',
    [id],
  )
  return children.map((child) => child.id)
}

async function assertNoTransactions(tx: WriteTx, ids: string[], message: string) {
  const marks = ids.map(() => '?').join(', ')
  const used = await tx.getOptional(
    `SELECT id FROM transactions WHERE category_id IN (${marks}) LIMIT 1`,
    ids,
  )
  if (used) {
    throw new IntegrityError(message)
  }
}

async function assertNoChildren(tx: WriteTx, row: CategoryRow, advice: string) {
  const child = await tx.getOptional('SELECT id FROM categories WHERE parent_id = ?', [row.id])
  if (child) {
    throw new IntegrityError(`“${row.name}” has categories under it. ${advice}`)
  }
}

/** What `restoreCategory` needs to undo a merge. */
interface CategoryMove {
  keptId: string
  transactionIds: string[]
}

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
    const moved = await tx.getAll<{ id: string }>(
      'SELECT id FROM transactions WHERE category_id = ?',
      [removed.id],
    )
    const move: CategoryMove = { keptId: kept.id, transactionIds: moved.map(({ id }) => id) }
    await moveTransactions(tx, move, removed.id, kept.id)
    await tx.execute('DELETE FROM categories WHERE id = ?', [removed.id])
    return { row: removed, move }
  })
}

export async function deleteCategory(id: string) {
  return powerSync.writeTransaction(async (tx) => {
    const row = await readCategory(tx, id)
    await assertNoChildren(tx, row, 'Move or delete its children first.')
    await assertNoTransactions(
      tx,
      [id],
      `“${row.name}” has transactions. Merge it into another category first.`,
    )
    await tx.execute('DELETE FROM categories WHERE id = ?', [id])
    return row
  })
}

async function moveTransactions(
  tx: WriteTx,
  { transactionIds }: CategoryMove,
  fromId: string,
  toId: string,
) {
  const now = new Date().toISOString()
  for (const id of transactionIds) {
    await tx.execute(
      'UPDATE transactions SET category_id = ?, updated_at = ? WHERE id = ? AND category_id = ?',
      [toId, now, id, fromId],
    )
  }
}

/** Refuses when the tree has changed since the row was removed. */
export async function restoreCategory(row: CategoryRow, move?: CategoryMove) {
  await powerSync.writeTransaction(async (tx) => {
    if (row.parent_id) {
      const parent = await readParent(tx, row.parent_id)
      if (parent.kind !== row.kind) {
        throw new IntegrityError(`“${parent.name}” is of another kind now.`)
      }
    }
    await assertCategoryNameFree(tx, row.name, { kind: row.kind, parentId: row.parent_id }, row.id)
    await insertRow(tx, row)
    if (move) {
      await moveTransactions(tx, move, move.keptId, row.id)
    }
  })
}

function insertRow(tx: WriteTx, row: CategoryRow) {
  return tx.execute(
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
}
