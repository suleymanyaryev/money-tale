import { describe, expect, it } from 'vitest'
import type { PrintedLine } from '@/shared/receipt-reading/reading'
import { checkReply } from './check-reply'

const line: PrintedLine = {
  printed_text: 'Süýt "Näzli" 1 l',
  quantity: '2',
  unit: 'şt',
  size: '1 l',
  unit_price: '35,40',
  amount: '70,80',
  discount: null,
  price_before_discount: null,
  unsure: ['quantity'],
  suggestion: { item: 'milk', product: null, category: 'Food' },
}
const reading = {
  shop: 'Kerwen',
  date: '2026-12-20',
  total: '70,80',
  lines: [line],
  receipt_discount: null,
  unplaced: ['PAKET 1'],
  unsure: ['date'],
}
const withLine = (change: object) => ({ ...reading, lines: [line, { ...line, ...change }] })

describe('a reply of the right shape', () => {
  it('is the reading', () => {
    expect(checkReply(JSON.stringify(reading))).toEqual({ ok: true, reading })
  })

  it.each(['```json\n', '```\n', '\n ```JSON '])(
    'is accepted inside a code fence (%j)',
    (fence) => {
      expect(checkReply(`${fence}${JSON.stringify(reading)}\n\`\`\`\n`)).toEqual({
        ok: true,
        reading,
      })
    },
  )

  it('may leave out what was not printed', () => {
    const bare = {
      ...reading,
      shop: null,
      date: null,
      total: null,
      lines: [
        { ...line, quantity: null, unit: null, size: null, unit_price: null, suggestion: null },
      ],
    }
    expect(checkReply(JSON.stringify(bare))).toEqual({ ok: true, reading: bare })
  })

  it('may have two numbers in a text that is only shown, or not used', () => {
    const twice = {
      ...reading,
      receipt_discount: '10% -12,30',
      lines: [{ ...line, price_before_discount: '80,00 / 75,00' }],
    }
    expect(checkReply(JSON.stringify(twice))).toEqual({ ok: true, reading: twice })
  })
})

describe('a reply of another shape', () => {
  it.each([
    ['', 'The reply is empty.'],
    ['Here is your receipt: milk', 'The reply is not JSON.'],
    ['{"shop": "Kerwen", "lines": [', 'The reply is not JSON.'],
    ['[]', 'The reply is not a JSON object.'],
    ['null', 'The reply is not a JSON object.'],
  ])('is refused: %s', (text, reason) => {
    expect(checkReply(text)).toEqual({ ok: false, reason })
  })

  it.each([
    [{ ...reading, shop: 5 }, '"shop" must be a string or null.'],
    [{ ...reading, date: '20.12.2026' }, '"date" must be a date as YYYY-MM-DD, or null.'],
    [{ ...reading, date: '2026-02-30' }, '"date" must be a date as YYYY-MM-DD, or null.'],
    [{ ...reading, total: 70.8 }, '"total" must be a string or null.'],
    [{ ...reading, total: 'none' }, '"total" is "none", which is not an amount.'],
    [{ ...reading, receipt_discount: undefined }, '"receipt_discount" must be a string or null.'],
    [{ ...reading, unplaced: null }, '"unplaced" must be a list of strings.'],
    [{ ...reading, unsure: [1] }, '"unsure" must be a list of strings.'],
    [{ ...reading, lines: {} }, '"lines" must be a list.'],
    [{ ...reading, lines: ['milk'] }, '"lines[0]" must be an object.'],
    [withLine({ printed_text: '' }), '"lines[1].printed_text" must be a string that is not empty.'],
    [withLine({ amount: null }), '"lines[1].amount" must be a string, as printed.'],
    [withLine({ amount: '?' }), '"lines[1].amount" is "?", which is not an amount.'],
    [withLine({ quantity: 2 }), '"lines[1].quantity" must be a string or null.'],
    [withLine({ unit_price: 'a' }), '"lines[1].unit_price" is "a", which is not an amount.'],
    [withLine({ discount: '' }), '"lines[1].discount" is "", which is not an amount.'],
    [withLine({ unsure: 'amount' }), '"lines[1].unsure" must be a list of strings.'],
    [
      withLine({ suggestion: 'milk' }),
      '"lines[1].suggestion" must be null or an object with item, product and category, each a string or null.',
    ],
    [
      withLine({ suggestion: { item: 'milk' } }),
      '"lines[1].suggestion" must be null or an object with item, product and category, each a string or null.',
    ],
  ])('names its first fault: %#', (reply, reason) => {
    const checked = checkReply(JSON.stringify(reply))
    expect(checked.ok ? undefined : checked.reason).toBe(reason)
  })

  it('names only the first of two faults', () => {
    expect(checkReply(JSON.stringify({ ...reading, date: 'today', lines: null }))).toEqual({
      ok: false,
      reason: '"date" must be a date as YYYY-MM-DD, or null.',
    })
  })
})
