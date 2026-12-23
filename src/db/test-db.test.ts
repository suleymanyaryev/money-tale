import { describe, expect, it } from 'vitest'
import { appSchema } from './schema'
import { databaseMock, testDb } from './test-db'

describe('testDb', () => {
  it('has a view and a stored table for every table in the schema', async () => {
    const tx = testDb()
    for (const table of appSchema.tables) {
      await expect(
        tx.getOptional('SELECT type FROM sqlite_master WHERE name = ?', [table.viewName]),
      ).resolves.toEqual(expect.objectContaining({ type: 'view' }))
      await expect(
        tx.getOptional('SELECT type FROM sqlite_master WHERE name = ?', [table.name]),
      ).resolves.toEqual(expect.objectContaining({ type: 'table' }))
      const columns = ['id', ...table.columns.map((column) => column.name)].join(', ')
      await expect(tx.getOptional(`SELECT ${columns} FROM ${table.viewName}`)).resolves.toBeNull()
    }
  })

  it('rejects a bad statement instead of throwing at the call', async () => {
    const tx = testDb()
    let pending: Promise<unknown> | undefined
    expect(() => {
      pending = tx.execute('INSERT INTO nowhere VALUES (1)')
    }).not.toThrow()
    await expect(pending).rejects.toThrow('no such table')
    let lookup: Promise<unknown> | undefined
    expect(() => {
      lookup = tx.getOptional('SELECT * FROM nowhere')
    }).not.toThrow()
    await expect(lookup).rejects.toThrow('no such table')
  })

  it('writes through the view like PowerSync, so it cannot upsert', async () => {
    const tx = testDb()
    await tx.execute('INSERT INTO settings (id, value) VALUES (?, ?)', ['theme', 'dark'])
    await tx.execute('UPDATE settings SET value = ? WHERE id = ?', ['light', 'theme'])
    await expect(
      tx.getOptional('SELECT value FROM settings WHERE id = ?', ['theme']),
    ).resolves.toEqual(expect.objectContaining({ value: 'light' }))
    await expect(
      tx.execute(
        'INSERT INTO settings (id, value) VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET value = excluded.value',
        ['theme', 'dark'],
      ),
    ).rejects.toThrow('UPSERT')
  })

  it('rejects a second row with the same id', async () => {
    const tx = testDb()
    await tx.execute('INSERT INTO settings (id, value) VALUES (?, ?)', ['theme', 'dark'])
    await expect(
      tx.execute('INSERT INTO settings (id, value) VALUES (?, ?)', ['theme', 'light']),
    ).rejects.toThrow('UNIQUE')
  })

  it('deletes through the view', async () => {
    const tx = testDb()
    await tx.execute('INSERT INTO settings (id, value) VALUES (?, ?)', ['theme', 'dark'])
    await tx.execute('DELETE FROM settings WHERE id = ?', ['theme'])
    await expect(tx.getOptional('SELECT id FROM settings')).resolves.toBeNull()
  })

  it('reads several rows', async () => {
    const tx = testDb()
    await tx.execute('INSERT INTO settings (id, value) VALUES (?, ?)', ['a', '1'])
    await tx.execute('INSERT INTO settings (id, value) VALUES (?, ?)', ['b', '2'])
    await expect(tx.getAll('SELECT id FROM settings ORDER BY id')).resolves.toEqual([
      { id: 'a' },
      { id: 'b' },
    ])
    await expect(tx.getAll('SELECT id FROM settings WHERE id = ?', ['none'])).resolves.toEqual([])
  })
})

const add = (tx: ReturnType<typeof testDb>, id: string) =>
  tx.execute('INSERT INTO settings (id, value) VALUES (?, ?)', [id, 'x'])

describe('databaseMock', () => {
  it('undoes everything a failed write transaction wrote, as the real database does', async () => {
    const tx = testDb()
    const { powerSync } = databaseMock()
    const failing = powerSync.writeTransaction(async (inside) => {
      await add(inside, 'half')
      throw new Error('refused')
    })
    await expect(failing).rejects.toThrow('refused')
    await expect(tx.getAll('SELECT id FROM settings')).resolves.toEqual([])

    await powerSync.writeTransaction((inside) => add(inside, 'whole'))
    await expect(tx.getAll('SELECT id FROM settings')).resolves.toEqual([{ id: 'whole' }])
  })

  it('runs write transactions one after the other', async () => {
    const tx = testDb()
    const { powerSync } = databaseMock()
    const counted = () =>
      powerSync.writeTransaction(async (inside) => {
        const rows = await inside.getAll('SELECT id FROM settings')
        await add(inside, String(rows.length))
      })
    await Promise.all([counted(), counted()])
    await expect(tx.getAll('SELECT id FROM settings ORDER BY id')).resolves.toEqual([
      { id: '0' },
      { id: '1' },
    ])
  })
})
