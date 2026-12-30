import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  emptyEndpoint,
  isReadyToScan,
  type ScanningEndpoint,
} from '@/shared/receipt-reading/scanning-endpoint'
import { latestVersion, restoreBackup, takeBackupData } from './backup'
import { runMigrations, type WriteTx } from './migrations'
import {
  readEndpoint,
  saveConnectionTest,
  saveEndpointFields,
  saveImageTest,
  scanningEndpointQuery,
} from './scanning-endpoint'
import { testDb } from './test-db'

vi.mock('./database', async () => {
  const { databaseMock } = await import('./test-db')
  return databaseMock()
})

let tx: WriteTx

beforeEach(async () => {
  tx = testDb()
  await runMigrations(tx)
})

async function saved() {
  const { sql, parameters } = scanningEndpointQuery.compile()
  const row = await tx.getOptional<{ value: string }>(sql, [...parameters])
  return readEndpoint(row?.value)
}

const passed = { ok: true } as const
const failed = { ok: false, reason: 'The endpoint did not answer.' } as const

/** Sets an endpoint up as the dialog does, and gives it as it is saved. */
async function setUp() {
  await saveEndpointFields({ baseUrl: 'https://ai.example/v1', key: 'sk-secret' })
  await saveConnectionTest(await saved(), passed)
  await saveEndpointFields({ model: 'reader-2' })
  await saveImageTest(await saved(), passed)
  return saved()
}

describe('the saved scanning endpoint', () => {
  it('is empty until a field is saved', async () => {
    expect(await saved()).toEqual(emptyEndpoint)
  })

  it('is given by each write as it is saved, also when the write changes nothing', async () => {
    const endpoint = await setUp()
    expect(await saveEndpointFields({})).toEqual(endpoint)
    expect(await saveEndpointFields({ effort: 'low' })).toEqual({ ...endpoint, effort: 'low' })
    expect(await saveImageTest({ ...endpoint, model: 'old' }, failed)).toEqual(await saved())
  })

  it('is ready when it is read again after both tests passed', async () => {
    await setUp()
    expect(await saved()).toEqual({
      ...emptyEndpoint,
      baseUrl: 'https://ai.example/v1',
      key: 'sk-secret',
      model: 'reader-2',
      connectionTest: passed,
      imageTest: passed,
    })
    expect(isReadyToScan(await saved())).toBe(true)
  })

  it('keeps the effort level, the cap and the extra headers', async () => {
    const fields = { effort: 'low', maxTokens: 8000, extraHeaders: { 'x-session': 'a' } }
    await saveEndpointFields(fields)
    expect(await saved()).toEqual({ ...emptyEndpoint, ...fields })
  })

  it('keeps why a test failed', async () => {
    const endpoint = await setUp()
    await saveConnectionTest(endpoint, failed)
    await saveImageTest(endpoint, { ok: false, reason: 'This model does not read images.' })
    expect(await saved()).toEqual({
      ...endpoint,
      connectionTest: failed,
      imageTest: { ok: false, reason: 'This model does not read images.' },
    })
  })

  it('does not keep the models that a connection test gives', async () => {
    const endpoint = await setUp()
    const result = { ok: true as const, models: ['reader-2'] }
    await saveConnectionTest(endpoint, result)
    expect(await saved()).toEqual({ ...endpoint, connectionTest: { ok: true } })
  })

  it('loses the model and both tests with another key', async () => {
    const endpoint = await setUp()
    await saveEndpointFields({ key: 'sk-2' })
    expect(await saved()).toEqual({
      ...endpoint,
      key: 'sk-2',
      model: '',
      connectionTest: null,
      imageTest: null,
    })
  })
})

describe('a late test result', () => {
  it.each<[string, Partial<ScanningEndpoint>]>([
    ['base URL', { baseUrl: 'https://other.example/v1' }],
    ['key', { key: 'sk-2' }],
  ])('changes nothing when the %s was changed meanwhile', async (_field, change) => {
    const tested = await setUp()
    await saveEndpointFields(change)
    const changed = await saved()
    await saveConnectionTest(tested, passed)
    await saveImageTest(tested, passed)
    expect(await saved()).toEqual(changed)
  })

  it('of the image changes nothing when the model was changed meanwhile', async () => {
    const tested = await setUp()
    await saveEndpointFields({ model: 'reader-3' })
    await saveImageTest(tested, passed)
    expect(await saved()).toEqual({ ...tested, model: 'reader-3', imageTest: null })
  })

  it('of the connection keeps a model and an effort level that were changed meanwhile', async () => {
    const tested = await setUp()
    await saveEndpointFields({ model: 'reader-3', effort: 'high' })
    await saveConnectionTest(tested, failed)
    expect(await saved()).toEqual({
      ...tested,
      model: 'reader-3',
      effort: 'high',
      connectionTest: failed,
      imageTest: null,
    })
  })
})

describe('a backup', () => {
  it('does not hold the scanning endpoint, and a restore leaves it', async () => {
    const endpoint = await setUp()
    const { tables } = await takeBackupData()
    expect(JSON.stringify(tables)).not.toContain('sk-secret')

    await restoreBackup({
      databaseVersion: latestVersion,
      createdAt: '2026-12-13T08:00:00.000Z',
      tables,
    })
    expect(await saved()).toEqual(endpoint)
  })
})
