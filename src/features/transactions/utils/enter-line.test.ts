import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { WriteTx } from '@/db/migrations'
import { testDb } from '@/db/test-db'
import { readQuickLine } from '../logic/quick-line'
import { enterLines } from '../logic/several-lines'
import { enterLine } from './enter-line'

vi.mock('@/db/database', async () => {
  const { databaseMock } = await import('@/db/test-db')
  return databaseMock()
})

let tx: WriteTx

beforeEach(async () => {
  tx = testDb()
  await tx.execute("INSERT INTO categories (id, name, archived) VALUES ('debt', 'Debt', 0)")
  await tx.execute('INSERT INTO data_settings (id, value) VALUES (?, ?)', ['main_currency', 'TMT'])
  for (const [id, currency] of [
    ['cash', 'TMT'],
    ['home', 'TMT'],
    ['dollars', 'USD'],
  ]) {
    await tx.execute(
      'INSERT INTO wallets (id, name, currency, opening_balance, position, archived) VALUES (?, ?, ?, 0, 0, 0)',
      [id!, id!, currency!],
    )
  }
})

/** With no names in the lists, as the screen still has them while one entering runs. */
const read = (line: string) =>
  readQuickLine({
    text: line,
    categories: [{ id: 'debt', name: 'Debt', kind: null }],
    wallets: [
      { id: 'cash', name: 'Cash', currency: 'TMT' },
      { id: 'home', name: 'Home', currency: 'TMT' },
      { id: 'dollars', name: 'Dollars', currency: 'USD' },
    ],
    items: [],
    products: [],
    people: [],
    events: [],
    shops: [],
    tags: [],
    units: [],
    lastCategories: {},
    lastProductCategories: {},
    lastUnits: {},
    date: '2026-12-18',
    walletId: 'cash',
    mainCurrency: 'TMT',
    today: '2026-12-18',
  })

const enter = (text: string) => enterLines(text, read, (line) => enterLine(line, false))

const namesIn = async (table: 'items' | 'people' | 'tags' | 'events' | 'shops') => {
  const rows = await tx.getAll<{ name: string }>(`SELECT name FROM ${table}`)
  return rows.map(({ name }) => name)
}

describe('entering lines with new names', () => {
  it('creates them with the transaction, which points at them', async () => {
    const { left } = await enter('@Al #trip ^Eid_2027 shop:Kopetdag tea 5')

    expect(left).toEqual([])
    expect(
      await tx.getAll(`SELECT i.name AS item, e.name AS event, s.name AS shop, p.name AS person,
          g.name AS tag, t.amount, t.category_id, t.to_finish
        FROM transactions t
        JOIN items i ON i.id = t.item_id
        JOIN events e ON e.id = t.event_id
        JOIN shops s ON s.id = t.shop_id
        JOIN transaction_people tp ON tp.transaction_id = t.id
        JOIN people p ON p.id = tp.person_id
        JOIN transaction_tags tt ON tt.transaction_id = t.id
        JOIN tags g ON g.id = tt.tag_id`),
    ).toEqual([
      {
        item: 'tea',
        event: 'Eid 2027',
        shop: 'Kopetdag',
        person: 'Al',
        tag: 'trip',
        amount: -500,
        category_id: null,
        to_finish: 1,
      },
    ])
  })

  it('creates the same new name once, and the later lines use it', async () => {
    const { saved } = await enter('Labneh 3\n@Al labneh 4\n@al LABNEH 5')

    expect(saved).toHaveLength(3)
    expect(await namesIn('items')).toEqual(['Labneh'])
    expect(await namesIn('people')).toEqual(['Al'])
    expect(await tx.getAll('SELECT DISTINCT item_id FROM transactions')).toHaveLength(1)
  })

  it('creates the tags of a transfer', async () => {
    await enter('$cash > $home 20 #trip')

    expect(await namesIn('tags')).toEqual(['trip'])
    expect(await tx.getAll('SELECT id FROM transaction_tags')).toHaveLength(2)
  })

  it('creates the person of a debt', async () => {
    await enter('/debt @Al -500')

    expect(await namesIn('people')).toEqual(['Al'])
  })

  it('creates nothing for a line that cannot be read or has no amount', async () => {
    await enter('labneh\n@Al /nowhere 5\n/debt @Al @Bo -500')

    expect(await namesIn('items')).toEqual([])
    expect(await namesIn('people')).toEqual([])
  })

  it('creates nothing for a line that is refused when it is saved', async () => {
    // No dollar rate is stored.
    const { left } = await enter('$dollars @Al tea 5')

    expect(left).toHaveLength(1)
    expect(await namesIn('items')).toEqual([])
    expect(await namesIn('people')).toEqual([])
  })

  it('keeps the line with the reason when a name is refused', async () => {
    await tx.execute('INSERT INTO products (id, name) VALUES (?, ?)', ['ariel', 'Ariel'])

    const { left } = await enter('@Al ariel 5')

    expect(left).toMatchObject([
      { text: '@Al ariel 5', reason: 'A product already has this name.' },
    ])
    expect(await namesIn('people')).toEqual([])
    expect(await tx.getAll('SELECT id FROM transactions')).toEqual([])
  })
})
