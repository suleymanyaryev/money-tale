/**
 * The key of a password, see ADR 0006: PBKDF2 with SHA-256, 600,000 rounds, into 256 bits. Nothing
 * here may change for a profile or a file that exists: its data would stay locked. A new way needs a
 * new version, with this one kept for reading.
 *
 * The password is read as UTF-8 of its NFC form, untrimmed. NFC, as keyboards write a letter such as
 * "ň" as one character or as two; not NFKC, which would also merge characters that differ.
 *
 * A key, a salt and a check value are kept as lowercase hex. The key in that form is what the
 * database is opened with.
 */

/** What is kept of a password. Neither it nor the key can be read from it. */
export interface PasswordLock {
  version: 1
  salt: string
  /** The SHA-256 of the key, which tells a wrong password before anything is opened with it. */
  check: string
}

const toHex = (bytes: ArrayBuffer | Uint8Array) =>
  Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('')

const fromHex = (text: string) =>
  Uint8Array.from({ length: text.length / 2 }, (_, index) =>
    Number.parseInt(text.slice(index * 2, index * 2 + 2), 16),
  )

export async function keyFromPassword(password: string, salt: string) {
  const material = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password.normalize('NFC')),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  return toHex(
    await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(salt), iterations: 600_000 },
      material,
      256,
    ),
  )
}

const checkValue = async (key: string) => toHex(await crypto.subtle.digest('SHA-256', fromHex(key)))

/** For a new password: what to keep of it, and its key. */
export async function lockWithPassword(password: string) {
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)))
  const key = await keyFromPassword(password, salt)
  const lock: PasswordLock = { version: 1, salt, check: await checkValue(key) }
  return { lock, key }
}

/** The key, if the password is the one of the lock. */
export async function keyIfRight(password: string, lock: PasswordLock) {
  const key = await keyFromPassword(password, lock.salt)
  return (await checkValue(key)) === lock.check ? key : undefined
}
