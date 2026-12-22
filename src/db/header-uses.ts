import type { WriteTx } from './migrations'

/** The setting of the open receipt, see `receipts.ts`. */
export const openKey = 'open-receipt'

/** Where receipt headers name an entry of a list: stored receipts, and the open one with no lines yet. */
export interface HeaderUse {
  table: 'receipts' | 'receipt_people' | 'receipt_tags'
  column: 'wallet_id' | 'shop_id' | 'event_id' | 'person_id' | 'tag_id'
  /** In the header that the setting of the open receipt holds. */
  key: 'walletId' | 'shopId' | 'eventId' | 'personIds' | 'tagIds'
}

/** `id` is SQL, and stands in the result twice. `json_each` gives one row for a single id too. */
export const headerUseSql = ({ table, column, key }: HeaderUse, id: string) =>
  `SELECT 1 FROM ${table} WHERE ${column} = ${id} UNION ALL SELECT 1 FROM settings, json_each(settings.value, '$.${key}') AS named WHERE settings.id = '${openKey}' AND named.value = ${id}`

export async function isInHeader(tx: WriteTx, use: HeaderUse, id: string) {
  return Boolean(await tx.getOptional(`${headerUseSql(use, '?')} LIMIT 1`, [id, id]))
}

export async function readOpenSetting(tx: WriteTx) {
  const setting = await tx.getOptional<{ value: string }>(
    'SELECT value FROM settings WHERE id = ?',
    [openKey],
  )
  return setting?.value
}

export interface OpenHeaderMove {
  before: string
  after: string
}

/** Returns nothing when the open receipt has lines, or its header does not name `fromId`. */
export async function mergeInOpenHeader(
  tx: WriteTx,
  { key }: HeaderUse,
  fromId: string,
  toId: string,
): Promise<OpenHeaderMove | undefined> {
  const setting = await readOpenSetting(tx)
  if (!setting) {
    return undefined
  }
  const header = JSON.parse(setting) as Record<string, unknown>
  const named = header[key]
  if (named !== fromId && !(Array.isArray(named) && named.includes(fromId))) {
    return undefined
  }
  const merged = Array.isArray(named)
    ? [...new Set(named.map((id: unknown) => (id === fromId ? toId : id)))]
    : toId
  const after = JSON.stringify({ ...header, [key]: merged })
  await tx.execute('UPDATE settings SET value = ? WHERE id = ?', [after, openKey])
  return { before: setting, after }
}

/** A header changed or closed since the merge stays as it is. */
export const restoreOpenHeader = (tx: WriteTx, { before, after }: OpenHeaderMove) =>
  tx.execute('UPDATE settings SET value = ? WHERE id = ? AND value = ?', [before, openKey, after])
