/**
 * The file of a protected backup: JSON with the readable backup's text encrypted by AES-256-GCM.
 * Version 1 is the key of version 1 of `password-key`, made with the salt in the file, a nonce of
 * 12 bytes, and the content in base64 with the tag at its end. Nothing here may change for a file
 * that exists: it could never be read again. A new way needs a new version, with this one kept for
 * reading.
 */

import { fromHex, keyFromPassword, toHex } from './password-key'

const format = 'money-tale-protected-backup'

export interface ProtectedBackup {
  salt: string
  nonce: string
  content: string
}

const importKey = (key: string) =>
  crypto.subtle.importKey('raw', fromHex(key), 'AES-GCM', false, ['encrypt', 'decrypt'])

function toBase64(bytes: Uint8Array) {
  let binary = ''
  // In pieces, as the arguments of a call go on the stack, which a large backup would overflow.
  for (let start = 0; start < bytes.length; start += 0x80_00) {
    binary += String.fromCodePoint(...bytes.subarray(start, start + 0x80_00))
  }
  return btoa(binary)
}

const fromBase64 = (text: string) => Uint8Array.from(atob(text), (byte) => byte.codePointAt(0)!)

export async function protectBackup(text: string, { key, salt }: { key: string; salt: string }) {
  // A new one every time: two texts encrypted with one key and nonce give both away.
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const content = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    await importKey(key),
    new TextEncoder().encode(text),
  )
  const file = {
    format,
    version: 1,
    salt,
    nonce: toHex(iv),
    content: toBase64(new Uint8Array(content)),
  }
  return JSON.stringify(file, undefined, 2)
}

export function readProtectedBackup(text: string) {
  let file: (Partial<ProtectedBackup> & { format?: unknown; version?: unknown }) | null | undefined
  try {
    file = JSON.parse(text) as typeof file
  } catch {
    return
  }
  if (file?.format !== format) {
    return
  }
  const { version } = file
  if (typeof version !== 'number' || !Number.isSafeInteger(version) || version < 1) {
    return 'damaged'
  }
  return version > 1 ? 'newer' : (file as ProtectedBackup)
}

export async function openProtectedBackup(
  { salt, nonce, content }: ProtectedBackup,
  password: string,
) {
  try {
    const key = await importKey(await keyFromPassword(password, salt))
    const bytes = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: fromHex(nonce) },
      key,
      fromBase64(content),
    )
    return new TextDecoder().decode(bytes)
  } catch {
    // The values are whatever the file holds, so each step may refuse them.
    return
  }
}
