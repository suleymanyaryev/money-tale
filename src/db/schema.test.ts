import { describe, expect, it, vi } from 'vitest'
import { takeBackupData } from './backup'
import { runMigrations } from './migrations'
import { appSchema } from './schema'
import { testDb } from './test-db'

vi.mock('./database', async () => {
  const { databaseMock } = await import('./test-db')
  return databaseMock()
})

/**
 * Everything that has been released, which PowerSync must never lose.
 *
 * Adding a table or column to schema.ts passes without touching this list. Add it here when it
 * ships: in the change that releases it, not before, because until then it may still be changed.
 * Never edit or delete an entry to make this test pass: the schema change is the mistake.
 *
 * Released means in a version tag (see AGENTS.md). Everything before the first tag counts too.
 *
 * Keys are stored table names (`local_` prefix included). Each value gives the view name that
 * queries use and the type of every column. `id` is implicit.
 */
const released: Record<string, { view: string; columns: Record<string, string> }> = {
  local_app_meta: { view: 'app_meta', columns: { value: 'TEXT' } },
  local_settings: { view: 'settings', columns: { value: 'TEXT' } },
  local_data_settings: { view: 'data_settings', columns: { value: 'TEXT' } },
  local_wallets: {
    view: 'wallets',
    columns: {
      name: 'TEXT',
      currency: 'TEXT',
      opening_balance: 'INTEGER',
      position: 'INTEGER',
      archived: 'INTEGER',
      created_at: 'TEXT',
      updated_at: 'TEXT',
    },
  },
  local_rates: {
    view: 'rates',
    columns: {
      currency: 'TEXT',
      rate: 'REAL',
      start_date: 'TEXT',
      created_at: 'TEXT',
      updated_at: 'TEXT',
    },
  },
  local_categories: {
    view: 'categories',
    columns: {
      name: 'TEXT',
      kind: 'TEXT',
      parent_id: 'TEXT',
      icon: 'TEXT',
      color: 'TEXT',
      archived: 'INTEGER',
      created_at: 'TEXT',
      updated_at: 'TEXT',
    },
  },
  local_transactions: {
    view: 'transactions',
    columns: {
      date: 'TEXT',
      wallet_id: 'TEXT',
      amount: 'INTEGER',
      rate: 'REAL',
      category_id: 'TEXT',
      item_id: 'TEXT',
      product_id: 'TEXT',
      note: 'TEXT',
      to_finish: 'INTEGER',
      created_at: 'TEXT',
      updated_at: 'TEXT',
      event_id: 'TEXT',
      shop_id: 'TEXT',
      receipt_id: 'TEXT',
      position: 'INTEGER',
      price_before_discount: 'INTEGER',
      quantity: 'INTEGER',
      unit_id: 'TEXT',
      size_quantity: 'INTEGER',
      size_unit_id: 'TEXT',
      period_start: 'TEXT',
      period_end: 'TEXT',
      original_amount: 'INTEGER',
      original_currency: 'TEXT',
      transfer_id: 'TEXT',
      rate_typed: 'INTEGER',
      printed_text: 'TEXT',
    },
  },
  local_items: {
    view: 'items',
    columns: {
      name: 'TEXT',
      parent_id: 'TEXT',
      created_at: 'TEXT',
      updated_at: 'TEXT',
    },
  },
  local_products: {
    view: 'products',
    columns: {
      name: 'TEXT',
      item_id: 'TEXT',
      unit_id: 'TEXT',
      size_quantity: 'INTEGER',
      size_unit_id: 'TEXT',
      created_at: 'TEXT',
      updated_at: 'TEXT',
    },
  },
  local_units: {
    view: 'units',
    columns: { name: 'TEXT', created_at: 'TEXT', updated_at: 'TEXT' },
  },
  local_people: {
    view: 'people',
    columns: { name: 'TEXT', created_at: 'TEXT', updated_at: 'TEXT' },
  },
  local_transaction_people: {
    view: 'transaction_people',
    columns: { transaction_id: 'TEXT', person_id: 'TEXT' },
  },
  local_events: {
    view: 'events',
    columns: {
      name: 'TEXT',
      start_date: 'TEXT',
      end_date: 'TEXT',
      created_at: 'TEXT',
      updated_at: 'TEXT',
    },
  },
  local_shops: {
    view: 'shops',
    columns: { name: 'TEXT', created_at: 'TEXT', updated_at: 'TEXT' },
  },
  local_tags: {
    view: 'tags',
    columns: { name: 'TEXT', created_at: 'TEXT', updated_at: 'TEXT' },
  },
  local_transaction_tags: {
    view: 'transaction_tags',
    columns: { transaction_id: 'TEXT', tag_id: 'TEXT' },
  },
  local_receipts: {
    view: 'receipts',
    columns: {
      date: 'TEXT',
      wallet_id: 'TEXT',
      shop_id: 'TEXT',
      event_id: 'TEXT',
      printed_total: 'INTEGER',
      note: 'TEXT',
      created_at: 'TEXT',
      updated_at: 'TEXT',
    },
  },
  local_receipt_people: {
    view: 'receipt_people',
    columns: { receipt_id: 'TEXT', person_id: 'TEXT' },
  },
  local_receipt_tags: {
    view: 'receipt_tags',
    columns: { receipt_id: 'TEXT', tag_id: 'TEXT' },
  },
}

interface SchemaTable {
  name: string
  viewName: string
  localOnly: boolean
  columns: { name: string; type?: string }[]
}

/** Lists every way the tables break a promise made by an earlier release. */
function findBreakingChanges(promised: typeof released, tables: SchemaTable[]) {
  const problems: string[] = []
  for (const [name, table] of Object.entries(promised)) {
    const current = tables.find((candidate) => candidate.name === name)
    if (!current) {
      problems.push(`Table ${name} is gone or was renamed.`)
      continue
    }
    if (current.viewName !== table.view) {
      problems.push(
        `Table ${name} had the view name ${table.view} and now has ${current.viewName}.`,
      )
    }
    if (!current.localOnly) {
      problems.push(`Table ${name} lost its localOnly flag.`)
    }
    for (const [column, type] of Object.entries(table.columns)) {
      const found = current.columns.find((candidate) => candidate.name === column)
      if (!found) {
        problems.push(`Column ${name}.${column} is gone or was renamed.`)
      } else if (found.type !== type) {
        problems.push(`Column ${name}.${column} was ${type} and is now ${found.type}.`)
      }
    }
  }
  return problems
}

const danger = (problems: string[]) =>
  [
    'The schema breaks a released table or column:',
    ...problems.map((problem) => `  - ${problem}`),
    '',
    'PowerSync deletes the stored data of anything that disappears from the schema or changes its',
    'stored name, and it removes the data of a table that stops being localOnly. People would lose',
    'their records, and nothing can bring them back.',
    'Revert the change to src/db/schema.ts. To rename or reshape data, add a new table or column,',
    'copy the rows across in a migration (src/db/migrations.ts), and keep the old one.',
    'Do not edit the released list in schema.test.ts to make this pass.',
  ].join('\n')

const table = (changes: Partial<SchemaTable> = {}): SchemaTable => ({
  name: 'local_notes',
  viewName: 'notes',
  localOnly: true,
  columns: [
    { name: 'title', type: 'TEXT' },
    { name: 'size', type: 'INTEGER' },
  ],
  ...changes,
})
const promised = { local_notes: { view: 'notes', columns: { title: 'TEXT', size: 'INTEGER' } } }

describe('released schema', () => {
  it('keeps every released table and column as it was shipped', () => {
    const problems = findBreakingChanges(released, appSchema.tables)
    expect(problems, danger(problems)).toEqual([])
  })

  describe('the check itself', () => {
    it('accepts the same table', () => {
      expect(findBreakingChanges(promised, [table()])).toEqual([])
    })

    it('accepts new tables and new columns', () => {
      const wider = table({ columns: [...table().columns, { name: 'extra', type: 'REAL' }] })
      const other = table({ name: 'local_other', viewName: 'other' })
      expect(findBreakingChanges(promised, [wider, other])).toEqual([])
    })

    it('reports a removed table', () => {
      expect(findBreakingChanges(promised, [])).toEqual([
        'Table local_notes is gone or was renamed.',
      ])
    })

    it('reports a renamed table', () => {
      const renamed = table({ name: 'local_memos' })
      expect(findBreakingChanges(promised, [renamed])).toHaveLength(1)
    })

    it('reports a changed view name', () => {
      expect(findBreakingChanges(promised, [table({ viewName: 'memos' })])).toEqual([
        'Table local_notes had the view name notes and now has memos.',
      ])
    })

    it('reports a table that lost localOnly', () => {
      expect(findBreakingChanges(promised, [table({ localOnly: false })])).toEqual([
        'Table local_notes lost its localOnly flag.',
      ])
    })

    it('reports a removed or renamed column', () => {
      const columns = [
        { name: 'heading', type: 'TEXT' },
        { name: 'size', type: 'INTEGER' },
      ]
      expect(findBreakingChanges(promised, [table({ columns })])).toEqual([
        'Column local_notes.title is gone or was renamed.',
      ])
    })

    it('reports a column whose type changed', () => {
      const columns = [
        { name: 'title', type: 'TEXT' },
        { name: 'size', type: 'REAL' },
      ]
      expect(findBreakingChanges(promised, [table({ columns })])).toEqual([
        'Column local_notes.size was INTEGER and is now REAL.',
      ])
    })
  })
})

describe('a backup', () => {
  it('holds every released table except the device settings and the facts about this database', async () => {
    await runMigrations(testDb())
    const { tables } = await takeBackupData()
    const views = Object.values(released).map(({ view }) => view)
    expect(Object.keys(tables)).toEqual(
      expect.arrayContaining(views.filter((view) => view !== 'settings' && view !== 'app_meta')),
    )
  })
})

describe('transactions table', () => {
  it('is indexed by date, wallet, category, item, product, event, shop, receipt and transfer, for the list and the balances', () => {
    const transactions = appSchema.tables.find(
      (candidate) => candidate.name === 'local_transactions',
    )
    const indexed = transactions?.indexes.flatMap((index) => index.columns.map((c) => c.name))
    expect(new Set(indexed)).toEqual(
      new Set([
        'category_id',
        'date',
        'event_id',
        'item_id',
        'product_id',
        'receipt_id',
        'shop_id',
        'transfer_id',
        'wallet_id',
      ]),
    )
  })
})

describe('products table', () => {
  it('is indexed by item, for the products of an item', () => {
    const products = appSchema.tables.find((candidate) => candidate.name === 'local_products')
    const indexed = products?.indexes.flatMap((index) => index.columns.map((c) => c.name))
    expect(indexed).toEqual(['item_id'])
  })
})

describe('transaction_people table', () => {
  it('is indexed by both of its columns, for the people of a transaction and the transactions of a person', () => {
    const links = appSchema.tables.find(
      (candidate) => candidate.name === 'local_transaction_people',
    )
    const indexed = links?.indexes.flatMap((index) => index.columns.map((c) => c.name))
    expect(new Set(indexed)).toEqual(new Set(['transaction_id', 'person_id']))
  })
})

describe('transaction_tags table', () => {
  it('is indexed by both of its columns, for the tags of a transaction and the transactions of a tag', () => {
    const links = appSchema.tables.find((candidate) => candidate.name === 'local_transaction_tags')
    const indexed = links?.indexes.flatMap((index) => index.columns.map((c) => c.name))
    expect(new Set(indexed)).toEqual(new Set(['transaction_id', 'tag_id']))
  })
})

describe.each([
  ['receipt_people', 'person_id'],
  ['receipt_tags', 'tag_id'],
])('%s table', (view, column) => {
  it('is indexed by both of its columns, for the header of a receipt and the receipts of a name', () => {
    const links = appSchema.tables.find((candidate) => candidate.name === `local_${view}`)
    const indexed = links?.indexes.flatMap((index) => index.columns.map((c) => c.name))
    expect(new Set(indexed)).toEqual(new Set(['receipt_id', column]))
  })
})
