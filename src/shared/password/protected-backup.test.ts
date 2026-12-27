import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { keyFromPassword } from './password-key'
import { openProtectedBackup, protectBackup, readProtectedBackup } from './protected-backup'

const salt = '000102030405060708090a0b0c0d0e0f'
const password = 'sesame'
const lock = { salt, key: await keyFromPassword(password, salt) }

const readable = JSON.stringify({
  format: 'money-tale-backup',
  tables: { wallets: [{ id: 'cash', name: 'Nagt pul, ň, Наличные' }] },
})

async function protectedFile(text = readable) {
  const file = readProtectedBackup(await protectBackup(text, lock))
  if (typeof file !== 'object') {
    throw new TypeError(`not read as a protected backup: ${file}`)
  }
  return file
}

type File = Parameters<typeof openProtectedBackup>[0]

/** Another digit or letter in the place of the first one. */
const changed = (text: string) => (text.startsWith('0') ? '1' : '0') + text.slice(1)

const fileWith = (changes: object) =>
  JSON.stringify({ format: 'money-tale-protected-backup', version: 1, ...changes })

describe('a protected backup', () => {
  it('opens with its password and gives back the same text', async () => {
    expect(await openProtectedBackup(await protectedFile(), password)).toBe(readable)
  })

  it('is JSON that shows its name, its version and its salt, and nothing of what it holds', async () => {
    const text = await protectBackup(readable, lock)

    expect(JSON.parse(text)).toEqual({
      format: 'money-tale-protected-backup',
      version: 1,
      salt,
      nonce: expect.stringMatching(/^[\da-f]{24}$/) as string,
      content: expect.stringMatching(/^[\d+/A-Za-z]+={0,2}$/) as string,
    })
    expect(text).not.toMatch(/Nagt pul|wallets|money-tale-backup/)
  })

  it('has a new nonce every time, so the same text is never encrypted the same way', async () => {
    const [first, second] = await Promise.all([protectedFile(), protectedFile()])

    expect(second.nonce).not.toBe(first.nonce)
    expect(second.content).not.toBe(first.content)
  })

  it.each(['Sesame', 'sesame ', ''])('is not opened with "%s"', async (wrong) => {
    expect(await openProtectedBackup(await protectedFile(), wrong)).toBeUndefined()
  })

  it.each([
    ['content with another byte', (file: File) => ({ content: changed(file.content) })],
    ['content cut off', (file: File) => ({ content: file.content.slice(0, -4) })],
    ['content that is not base64', (file: File) => ({ content: `?${file.content}` })],
    ['another nonce', (file: File) => ({ nonce: changed(file.nonce) })],
    ['another salt', (file: File) => ({ salt: changed(file.salt) })],
    ['no content', () => ({ content: undefined })],
    ['no salt', () => ({ salt: undefined })],
  ])('is not opened once changed by hand: %s', async (_, change) => {
    const file = await protectedFile()

    expect(
      await openProtectedBackup({ ...file, ...change(file) } as File, password),
    ).toBeUndefined()
  })

  // More than the arguments of one call can take: 20,000 transactions are a few MB of text.
  it('holds a large backup', async () => {
    const transactions = Array.from({ length: 20_000 }, (_, index) => ({
      id: crypto.randomUUID(),
      wallet_id: crypto.randomUUID(),
      category_id: crypto.randomUUID(),
      date: '2026-12-20',
      amount: -index,
      rate: 1,
      note: 'bread and tea',
      created_at: '2026-12-20T18:04:11.482Z',
    }))
    const large = JSON.stringify({ format: 'money-tale-backup', tables: { transactions } }, null, 2)
    expect(large.length).toBeGreaterThan(5_000_000)

    expect(await openProtectedBackup(await protectedFile(large), password)).toBe(large)
  })
})

describe('a chosen file', () => {
  it.each([
    ['a readable backup', readable],
    ['not JSON', 'date,amount'],
    ['only null', 'null'],
    ['a list', '[1]'],
  ])('is not protected when it is %s', (_, text) => {
    expect(readProtectedBackup(text)).toBeUndefined()
  })

  it('is from a newer app when it has a later version', () => {
    expect(readProtectedBackup(fileWith({ version: 2 }))).toBe('newer')
  })

  it.each([undefined, '1', 0, 1.5])('is damaged when its version is %j', (version) => {
    expect(readProtectedBackup(fileWith({ version }))).toBe('damaged')
  })
})

// The format of version 1 can never change once released: a file made with it would be lost. The
// sample was made with Node, not with this code, from made-up data and the made-up password here:
//   key = crypto.pbkdf2Sync(password.normalize('NFC'), salt, 600_000, 32, 'sha256')
//   content = AES-256-GCM of the UTF-8 text with that key and the nonce, then the tag, as base64
describe('the sample of a protected backup of version 1', () => {
  it('opens with its password', async () => {
    const file = readProtectedBackup(
      readFileSync(join(import.meta.dirname, 'protected-backup-v1.sample.json'), 'utf8'),
    )
    expect(typeof file).toBe('object')

    const text = await openProtectedBackup(file as File, 'nusga açary ň')

    expect(JSON.parse(text!)).toEqual({
      format: 'money-tale-backup',
      databaseVersion: 5,
      appVersion: '0.1.0',
      createdAt: '2026-12-20T18:04:11.482Z',
      tables: {
        wallets: [
          {
            id: 'sample-wallet',
            name: 'Nagt pul, Наличные',
            currency: 'TMT',
            opening_balance: 150_025,
          },
        ],
      },
    })
  })
})
