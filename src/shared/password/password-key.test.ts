import { describe, expect, it } from 'vitest'
import { keyFromPassword, keyIfRight, lockWithPassword } from './password-key'

// The way a key is made can never change once released: a change locks every profile made before it.
// The expected values come from Node, not from this code:
//   key = crypto.pbkdf2Sync(password.normalize('NFC'), salt, 600_000, 32, 'sha256')
//   check = crypto.createHash('sha256').update(key).digest('hex')
const salt = '000102030405060708090a0b0c0d0e0f'
// Not a secret, though the secret scan takes it for one: the key of the made-up password and salt here.
const key = '99430f0d00a5392a70de76d2ffc26434f00c0f7d5ec78406fef96e68844616b7' // gitleaks:allow
const check = '8edc0e3e4dea3a239d99b08c46ee835bea4b5b7612bd29bbeabcb7a82646851b'
const password = 'ň ý'

describe('keyFromPassword', () => {
  it('stretches a password as it was released', async () => {
    expect(await keyFromPassword(password, salt)).toBe(key)
  })

  it('gives the same key for a letter typed as one character or as two', async () => {
    const typedAsTwo = password.normalize('NFD')
    expect(typedAsTwo).not.toBe(password)

    expect(await keyFromPassword(typedAsTwo, salt)).toBe(key)
  })

  it('gives another key with another salt', async () => {
    expect(await keyFromPassword(password, 'ff'.repeat(16))).not.toBe(key)
  })
})

describe('keyIfRight', () => {
  const lock = { version: 1 as const, salt, check }

  it('gives the key for the right password', async () => {
    expect(await keyIfRight(password, lock)).toBe(key)
  })

  it.each(['ň y', `${password} `, ''])('refuses "%s"', async (wrong) => {
    expect(await keyIfRight(wrong, lock)).toBeUndefined()
  })
})

describe('lockWithPassword', () => {
  it('keeps a salt of 16 bytes and a check value, and opens with the same password', async () => {
    const made = await lockWithPassword('a')

    expect(Object.keys(made.lock)).toEqual(['version', 'salt', 'check'])
    expect(made.lock.version).toBe(1)
    expect(made.lock.salt).toMatch(/^[\da-f]{32}$/)
    expect(made.lock.check).toMatch(/^[\da-f]{64}$/)
    expect(made.key).toMatch(/^[\da-f]{64}$/)
    expect(await keyIfRight('a', made.lock)).toBe(made.key)
  })

  it('makes another salt, and so another key, each time', async () => {
    const [first, second] = await Promise.all([lockWithPassword('a'), lockWithPassword('a')])

    expect(second.lock.salt).not.toBe(first.lock.salt)
    expect(second.key).not.toBe(first.key)
  })
})
