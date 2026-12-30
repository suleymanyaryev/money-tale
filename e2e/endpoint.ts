import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import type { BrowserContext, Page } from '@playwright/test'
import { prefix } from './keys'
import { expect, test as base } from './server'

interface Question {
  messages: { content: string | { type: string; text?: string; image_url?: { url: string } }[] }[]
}

export interface ScanEndpoint {
  baseUrl: string
  /** What the model reads from every receipt, as in `src/shared/receipt-reading/reading.ts`. */
  reading: unknown
  /** The scans that were asked for, without the image test of Settings. */
  scans: Question[]
  /** While true, a scan gets no answer, so that it runs until the app ends it. */
  holds: boolean
  /** How many scans the app ended before their answer. */
  ended: number
}

interface Fixtures {
  endpoint: ScanEndpoint
  /**
   * Fails the test when a page asks an address other than the app's and the endpoint's. In Chrome it
   * also hears the service worker, in WebKit only the pages.
   */
  allowOnlyOwnAddresses: (context: BrowserContext) => void
}

const isScan = (question: string) => !question.includes('Which number is in this image?')

/** An endpoint of the OpenAI style on this computer, with one model. */
export const test = base.extend<Fixtures>({
  allowOnlyOwnAddresses: async ({ app, endpoint }, provide) => {
    const asked = new Set<string>()
    await provide((context) => {
      context.on('request', (request) => {
        const { protocol, origin } = new URL(request.url())
        if (protocol.startsWith('http')) {
          asked.add(origin)
        }
      })
    })
    const allowed = new Set([app.url, new URL(endpoint.baseUrl).origin])
    expect([...asked].filter((origin) => !allowed.has(origin))).toEqual([])
  },
  context: async ({ context, allowOnlyOwnAddresses }, provide) => {
    allowOnlyOwnAddresses(context)
    await provide(context)
  },
  endpoint: async ({}, provide) => {
    const endpoint: ScanEndpoint = {
      baseUrl: '',
      reading: undefined,
      scans: [],
      holds: false,
      ended: 0,
    }
    const answerTo = (body: string) => {
      const question = JSON.parse(body) as Question
      if (!isScan(body)) {
        return '7394'
      }
      endpoint.scans.push(question)
      return JSON.stringify(endpoint.reading)
    }
    const server = createServer((request, response) => {
      let body = ''
      request.on('data', (part: Buffer) => (body += part.toString()))
      request.on('end', () => {
        response.setHeader('access-control-allow-origin', '*')
        response.setHeader('access-control-allow-headers', '*, authorization')
        if (request.method === 'OPTIONS') {
          response.end()
        } else if (request.url === '/v1/models') {
          response.end(JSON.stringify({ data: [{ id: 'reader' }] }))
        } else {
          const event = { choices: [{ delta: { content: answerTo(body) } }] }
          if (endpoint.holds && isScan(body)) {
            response.on('close', () => endpoint.ended++)
            return
          }
          response.end(`data: ${JSON.stringify(event)}\n\ndata: [DONE]\n\n`)
        }
      })
    })
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    endpoint.baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1`
    await provide(endpoint)
    server.closeAllConnections()
    await new Promise((resolve) => server.close(resolve))
  },
})

/** Sets the endpoint in Settings by keyboard, to the end of both tests, and stays there. */
export async function setEndpoint(page: Page, { baseUrl }: ScanEndpoint) {
  await prefix(page, 's')
  await page.getByRole('button', { name: 'Set up' }).press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Scanning endpoint' })
  await expect(dialog.getByLabel('Base URL')).toBeFocused()
  await page.keyboard.type(baseUrl)
  await page.keyboard.press('Tab')
  await page.keyboard.type('a key')
  await page.keyboard.press('Enter')
  // The passed connection test moves the keyboard to the model.
  await expect(dialog.getByRole('combobox', { name: 'Model' })).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await page.getByRole('option', { name: 'reader' }).press('Enter')
  await expect(dialog).toContainText('Ready to scan')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
}

export { expect } from './server'
