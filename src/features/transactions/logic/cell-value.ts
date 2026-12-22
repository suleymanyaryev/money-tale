import type { CurrencyCode } from '@/shared/money/currencies'
import { editableAmount } from '@/shared/money/money'
import { readDay } from './days'
import { readMarkerCell } from './marker-cell'
import { setOnReceipt } from './quick-line'
import { eventText, peopleText, shopText, tagsText } from './marker-text'
import { takenText, type ListName } from './suggestions'
import { sumAmount } from './sum-amount'

export const gridFields = [
  'item',
  'amount',
  'category',
  'wallet',
  'people',
  'tags',
  'event',
  'note',
  'more',
] as const
export type GridField = (typeof gridFields)[number]
/**
 * The grid's fields, and the date and the shop, which the details pane edits on its own. `shop name`
 * is the shop on a receipt's slip, written with no `shop:` as nothing else goes there.
 */
export type CellField = GridField | 'date' | 'shop' | 'shop name'

/** A row of the batch grid: a saved transaction, or an empty row that is not saved yet. */
export interface GridRow {
  id: string
  saved: boolean
  date: string
  itemId: string | null
  /** Minor units of the wallet's currency: signed when saved, unsigned or missing when not. */
  amount: number | null
  categoryId: string | null
  walletId: string
  personIds: string[]
  eventId: string | null
  shopId: string | null
  tagIds: string[]
  note: string
  toFinish: boolean
}

interface NamedLists {
  currency: CurrencyCode
  /** Reads a date typed without its year. */
  today: string
  /** The date of the add pane. The More cell shows `date:` only for a row on another day. */
  batchDate?: string
  /** The row is a line of a receipt, which sets the date and the shop. */
  onReceipt?: boolean
  items: { id: string; name: string }[]
  /** All of them, because a row may keep an archived one. A new choice is only an active one. */
  categories: { id: string; name: string; archived?: number }[]
  wallets: { id: string; name: string; archived?: number }[]
  people: { id: string; name: string }[]
  events: { id: string; name: string }[]
  shops: { id: string; name: string }[]
  tags: { id: string; name: string }[]
}

/** What is stored for the field, as the fields of a change. */
export interface CellChange {
  itemId?: string | null
  amount?: number
  categoryId?: string | null
  walletId?: string
  personIds?: string[]
  tagIds?: string[]
  eventId?: string | null
  shopId?: string | null
  date?: string
  note?: string
  toFinish?: boolean
}

export type CellReading = { ok: true; change: CellChange } | { ok: false; reason: string }

export function readCell(field: CellField, text: string, lists: NamedLists): CellReading {
  const typed = text.trim()
  const named = (list: { id: string; name: string; archived?: number }[]) =>
    list.find(({ name, archived }) => !archived && name.toLowerCase() === typed.toLowerCase())

  switch (field) {
    case 'item': {
      const item = named(lists.items)
      return !typed || item
        ? { ok: true, change: { itemId: item?.id ?? null } }
        : { ok: false, reason: `No item “${typed}”. Pick one, or choose Create “${typed}”.` }
    }
    case 'category': {
      const category = named(lists.categories)
      return !typed || category
        ? { ok: true, change: { categoryId: category?.id ?? null } }
        : {
            ok: false,
            reason: `No category “${typed}”. Categories are added on the Categories page.`,
          }
    }
    case 'wallet': {
      const wallet = named(lists.wallets)
      if (wallet) {
        return { ok: true, change: { walletId: wallet.id } }
      }
      return {
        ok: false,
        reason: typed ? `No wallet “${typed}”.` : 'A transaction needs a wallet.',
      }
    }
    case 'amount': {
      if (!typed) {
        return { ok: false, reason: 'A saved amount cannot be cleared.' }
      }
      const amount = sumAmount(typed, lists.currency)
      if (!amount.ok) {
        return amount
      }
      return amount.minor > 0
        ? { ok: true, change: { amount: amount.minor } }
        : { ok: false, reason: 'Type an amount above zero.' }
    }
    case 'shop name': {
      return readShopName(typed, lists)
    }
    case 'people':
    case 'tags':
    case 'event':
    case 'shop': {
      return readMarkerField(field, typed, lists)
    }
    case 'date': {
      return readDate(typed, lists.today)
    }
    case 'note': {
      return { ok: true, change: { note: typed } }
    }
    case 'more': {
      return lists.onReceipt ? readMoreOnReceipt(typed, lists) : readMore(typed, lists)
    }
  }
}

function readShopName(typed: string, { shops }: NamedLists): CellReading {
  const shop = shops.find(({ name }) => name.toLowerCase() === typed.toLowerCase())
  return !typed || shop
    ? { ok: true, change: { shopId: shop?.id ?? null } }
    : { ok: false, reason: `No shop “${typed}”. Pick one, or choose Create “${typed}”.` }
}

function readMarkerField(field: CellField, typed: string, lists: NamedLists): CellReading {
  const marker = markerOfField[field]!
  const { ids, reason } = readMarkerCell(typed, marker, lists)
  return reason ? { ok: false, reason } : { ok: true, change: changeOf[marker](ids) }
}

/**
 * `?`, `date:` and `shop:`, as in the quick line. A missing `?` clears the mark and a missing
 * `shop:` clears the shop, a missing date keeps the day.
 */
function readMore(typed: string, lists: NamedLists): CellReading {
  const change: CellChange = { toFinish: false }
  const shopWords: string[] = []
  const words = typed.split(/\s+/).filter(Boolean)
  for (const word of words) {
    if (word === '?' && !change.toFinish) {
      change.toFinish = true
    } else if (word.startsWith('date:') && change.date === undefined) {
      const date = readDay(word.slice('date:'.length), lists.today)
      if (!date) {
        return { ok: false, reason: 'Type a real day, such as date:12-18 or date:2026-12-18.' }
      }
      change.date = date
    } else if (word.startsWith('shop:')) {
      shopWords.push(word)
    } else {
      return { ok: false, reason: 'Only ?, date: and shop: go in More.' }
    }
  }
  const { ids, reason } = readMarkerCell(shopWords.join(' '), 'shop', lists)
  return reason
    ? { ok: false, reason }
    : { ok: true, change: { ...change, shopId: ids[0] ?? null } }
}

/** The receipt sets the date and the shop, so neither goes here and a missing one clears nothing. */
function readMoreOnReceipt(typed: string, lists: NamedLists): CellReading {
  const words = typed.split(/\s+/).filter(Boolean)
  const other = words.find((word) => word !== '?')
  if (other) {
    return { ok: false, reason: setOnReceipt(other) ?? 'Only ? goes in More.' }
  }
  const reading = readMore(typed, lists)
  return reading.ok ? { ok: true, change: { ...reading.change, shopId: undefined } } : reading
}

function readDate(typed: string, today: string): CellReading {
  const date = readDay(typed, today)
  if (date) {
    return { ok: true, change: { date } }
  }
  return {
    ok: false,
    reason: typed ? 'Type a real day, such as 12-18 or 2026-12-18.' : 'A transaction needs a date.',
  }
}

const markerOfField: Partial<Record<CellField, 'person' | 'tag' | 'event' | 'shop'>> = {
  people: 'person',
  tags: 'tag',
  event: 'event',
  shop: 'shop',
  more: 'shop',
}

const changeOf = {
  person: (ids: string[]): CellChange => ({ personIds: ids }),
  tag: (ids: string[]): CellChange => ({ tagIds: ids }),
  event: (ids: string[]): CellChange => ({ eventId: ids[0] ?? null }),
  shop: (ids: string[]): CellChange => ({ shopId: ids[0] ?? null }),
}

/**
 * The name typed at the end of a cell, which the suggestions are for, and the whole cell text once
 * a name is taken for it. Only the cell's own marker is suggested, and the More cell takes shops.
 */
export function typedName(
  field: CellField,
  text: string,
  lists: Omit<NamedLists, 'currency' | 'today' | 'categories' | 'wallets'>,
): { list: ListName; text: string; completed: (name: string) => string } | undefined {
  if (field === 'item' || field === 'category' || field === 'wallet') {
    return { list: field, text, completed: (name) => name }
  }
  if (field === 'shop name') {
    return { list: 'shop', text, completed: (name) => name }
  }
  if (field === 'more' && lists.onReceipt) {
    return undefined
  }
  const marker = markerOfField[field]
  const typing = marker && readMarkerCell(text, marker, lists).typing
  if (!marker || typing?.list !== marker) {
    return undefined
  }
  return {
    list: marker,
    text: typing.text,
    completed: (name) => `${text.slice(0, typing.start)}${takenText(marker, name)}`,
  }
}

/** What the cell holds, and what editing it starts from. */
export function cellText(row: GridRow, field: CellField, lists: NamedLists) {
  switch (field) {
    case 'item': {
      return lists.items.find(({ id }) => id === row.itemId)?.name ?? ''
    }
    case 'amount': {
      return row.amount === null ? '' : editableAmount(Math.abs(row.amount), lists.currency)
    }
    case 'category': {
      return lists.categories.find(({ id }) => id === row.categoryId)?.name ?? ''
    }
    case 'wallet': {
      return lists.wallets.find(({ id }) => id === row.walletId)?.name ?? ''
    }
    case 'people': {
      return peopleText(row.personIds, lists.people)
    }
    case 'tags': {
      return tagsText(row.tagIds, lists.tags)
    }
    case 'event': {
      return eventText(row.eventId, lists.events)
    }
    case 'shop': {
      return shopText(row.shopId, lists.shops)
    }
    case 'shop name': {
      return lists.shops.find(({ id }) => id === row.shopId)?.name ?? ''
    }
    case 'date': {
      return row.date
    }
    case 'note': {
      return row.note
    }
    case 'more': {
      if (lists.onReceipt) {
        return row.toFinish ? '?' : ''
      }
      const date = row.date === lists.batchDate ? '' : `date:${row.date}`
      return [date, shopText(row.shopId, lists.shops), row.toFinish ? '?' : '']
        .filter(Boolean)
        .join(' ')
    }
  }
}

/** Where the grid and the details pane keep what a field refused. With no field it starts every key of the row. */
export const rejectionKey = (rowId: string, field: CellField | 'finish' | '') => `${rowId}:${field}`
