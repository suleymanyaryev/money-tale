import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { buildLanding } from './landing'

let out: string

beforeAll(() => {
  out = mkdtempSync(path.join(tmpdir(), 'landing-'))
  buildLanding(out)
})

afterAll(() => {
  rmSync(out, { recursive: true, force: true })
})

const read = (file: string) => readFileSync(path.join(out, file), 'utf8')

/** Every file a page or the stylesheet names, without the addresses of other sites and of sections. */
const filesNamedIn = (file: string) =>
  [...read(file).matchAll(/(?:href|src|srcset)="([^"]+)"|url\('([^']+)'\)/g)]
    .map((match) => match[1] ?? match[2] ?? '')
    .filter((address) => !/^(?:https?:|#)/.test(address) && address !== '/')
    .map((address) => address.replace(/^\//, ''))

describe('the built landing page', () => {
  it.each(['index.html', '404.html', 'style.css'])('has every file that %s names', (file) => {
    const named = filesNamedIn(file)

    expect(named.length).toBeGreaterThan(0)
    expect(named.filter((name) => !existsSync(path.join(out, name)))).toEqual([])
  })

  it('takes the colours from the brand tokens, not from a copy', () => {
    const tokens = readFileSync(path.join(import.meta.dirname, '../docs/branding/tokens.css'))

    expect(read('tokens.css')).toBe(tokens.toString())
    expect(read('style.css')).not.toMatch(/#[\da-f]{6}\b/i)
  })

  it('loads nothing from the app and runs no script', () => {
    const page = read('index.html')

    expect(page).not.toContain('<script')
    expect(page).not.toContain('serviceWorker')
    expect(page).not.toContain('manifest')
  })

  it('opens the app, the download and the source at their addresses', () => {
    const page = read('index.html')

    expect(page).toContain('href="https://money-tale.pages.dev"')
    expect(page).toContain('href="https://github.com/suleymanyaryev/money-tale/releases/latest"')
    expect(page).toContain('href="https://github.com/suleymanyaryev/money-tale"')
  })
})
