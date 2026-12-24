import { describe, expect, it } from 'vitest'
import { readQuickLine } from './quick-line'
import type { ReceiptValues } from './read-pieces'

const read = (text: string, receipt?: ReceiptValues) =>
  readQuickLine({
    text,
    categories: [
      { id: 'taxi', name: 'Taxi', kind: 'expense' },
      { id: 'debt', name: 'Debt', kind: null },
    ],
    wallets: [
      { id: 'cash', name: 'Cash', currency: 'TMT' },
      { id: 'dollars', name: 'Dollars', currency: 'USD' },
    ],
    items: [{ id: 'potato', name: 'Potato' }],
    products: [],
    people: [
      { id: 'ali', name: 'Ali' },
      { id: 'wife', name: 'Wife' },
    ],
    events: [{ id: 'ramadan', name: 'Ramadan' }],
    shops: [{ id: 'ak-gaya', name: 'Ak gaya' }],
    tags: [{ id: 'car', name: 'car' }],
    units: [{ id: 'kg', name: 'kg' }],
    lastCategories: {},
    lastProductCategories: {},
    lastUnits: {},
    date: '2026-12-10',
    walletId: 'cash',
    receipt,
    mainCurrency: 'TMT',
    today: '2026-12-18',
  })

const unreadable = (text: string, receipt?: ReceiptValues) =>
  read(text, receipt)
    .pieces.filter((piece) => piece.kind === 'unreadable')
    .map(({ start, end, reason }) => ({ word: text.slice(start, end), reason }))

const noWord = (word: string) =>
  `“${word}” is not an amount, and each word of a new item needs a letter.`

describe('a debt line', () => {
  it('reads minus as money out to the person, and plus as money in from them', () => {
    const lent = read('/debt @ali -500')
    expect(lent.draft).toEqual({
      kind: 'transaction',
      direction: 'out',
      date: '2026-12-10',
      walletId: 'cash',
      amount: 50_000,
      categoryId: 'debt',
      itemId: null,
      productId: null,
      personIds: ['ali'],
      eventId: null,
      shopId: null,
      tagIds: [],
      note: '',
      toFinish: false,
      priceBeforeDiscount: null,
      originalAmount: null,
      originalCurrency: null,
      refund: false,
      rate: null,
      quantity: null,
      unitId: null,
      sizeQuantity: null,
      sizeUnitId: null,
      periodStart: null,
      periodEnd: null,
    })
    expect(lent.fields).toMatchObject({ values: { direction: 'out', amount: 50_000 } })
    expect(read('/debt @ali +500').draft).toMatchObject({ direction: 'in', amount: 50_000 })
  })

  it('reads the minus sign the app shows as the one on the keyboard', () => {
    expect(read('/debt @ali −1950.5').draft).toEqual(read('/debt @ali -1950.5').draft)
    expect(read('/debt @ali −1950.5').draft).toMatchObject({ direction: 'out', amount: 195_050 })
  })

  it.each([
    '/debt @ali -1950.5 $cash orig:100usd date:12-17 #car ; for the car, +5 later',
    '#car orig:100usd -1950,5 date:12-17 $cash @ali /DEBT ; for the car, +5 later',
  ])('takes a wallet, original amount, date, tags and note in any order: %s', (text) => {
    expect(read(text).draft).toMatchObject({
      direction: 'out',
      amount: 195_050,
      walletId: 'cash',
      personIds: ['ali'],
      originalAmount: 10_000,
      originalCurrency: 'USD',
      date: '2026-12-17',
      tagIds: ['car'],
      note: 'for the car, +5 later',
    })
  })

  it('reads the amount with the decimals of the wallet named on the line', () => {
    expect(unreadable('-5.555 @ali /debt $dollars')).toHaveLength(1)
    expect(read('-5.55 @ali /debt $dollars').draft).toMatchObject({
      amount: 555,
      walletId: 'dollars',
    })
  })

  it.each([
    ['/debt', 'Add an amount'],
    ['/debt @ali', 'Add an amount'],
    ['/debt @ali orig:100usd', 'Add an amount'],
    ['/debt @ali 500', 'Add a sign: -500 is money out, +500 is money in'],
    ['/debt -500', 'Add a person, such as @ali'],
    ['/debt -500 @ali @wife', 'A debt transaction has one person'],
  ])('cannot be saved yet as %s, with every piece readable', (text, reason) => {
    const reading = read(text)
    expect(unreadable(text)).toEqual([])
    expect(reading.cannotSave).toBe(reason)
    expect(reading.draft).toBeUndefined()
  })

  it('keeps a person typed twice once', () => {
    const reading = read('/debt -500 @ali @ali')
    expect(reading.draft).toMatchObject({ personIds: ['ali'] })
    expect(reading.warnings).toEqual(['@ali twice, kept once'])
  })

  it.each([
    ['potato', 'item'],
    ['mango juice', 'item'],
    ['x2', 'quantity'],
    ['x2 kg', 'quantity'],
    ['x', 'item'],
    ['*5', 'price per unit'],
    ['shop:ak_gaya', 'shop'],
    ['shop:nowhere', 'shop'],
    ['^ramadan', 'event'],
    ['^nothing', 'event'],
    ['was:900', 'discount'],
    ['-10%', 'discount'],
    ['!refund', '!refund mark'],
    ['period:2026-11', 'period'],
    ['period:', 'period'],
    ['rate:19.5', 'rate'],
    ['fee:5', 'fee'],
    ['?', '? mark'],
  ])('has no %s', (word, noun) => {
    const text = `${word} /debt @ali -500`
    const reason = `A debt transaction has no ${noun}.`
    expect(unreadable(text)).toEqual([{ word, reason }])
    expect(read(text)).toMatchObject({ cannotSave: reason })
    expect(read(text).draft).toBeUndefined()
  })

  it('marks only what it never has', () => {
    expect(unreadable('/debt @ali potato -500 ?').map(({ word }) => word)).toEqual(['potato', '?'])
    expect(unreadable('x2 *5 /debt @ali').map(({ word }) => word)).toEqual(['x2', '*5'])
  })

  it.each(['-20+30', '+500-200', '-500+200.5', '−20+30', '+500−200'])(
    'takes no sum after the sign: %s',
    (word) => {
      expect(unreadable(`/debt @ali ${word}`)).toEqual([
        { word, reason: 'A debt transaction takes one amount after its sign, not a sum.' },
      ])
    },
  )

  it.each(['-', '−', '+'])('says that the sign %s stands straight before the amount', (sign) => {
    expect(unreadable(`/debt @ali ${sign} 500`)).toEqual([
      { word: sign, reason: 'Put the sign straight before the amount, such as -500.' },
    ])
  })

  it.each(['-0', '+0.00', '−0'])('refuses the amount %s', (word) => {
    const reason = 'Type an amount above zero.'
    expect(unreadable(`/debt @ali ${word}`)).toEqual([{ word, reason }])
    expect(read(`/debt @ali ${word}`)).toMatchObject({ cannotSave: reason })
    expect(read(`/debt @ali ${word}`).draft).toBeUndefined()
  })

  it('keeps the reasons of a line for what it may have', () => {
    expect(unreadable('/debt @ali -500 $nowhere')[0]!.reason).toContain('No wallet “nowhere”.')
    expect(unreadable('/debt @ali -500 orig:5tmt')[0]!.reason).toContain('cannot be in TMT')
    expect(unreadable('/debt @ali -500 +20')[0]!.reason).toBe('A line has one amount.')
    expect(unreadable('/debt @ali -500 colour:red')[0]!.reason).toBe('“colour:” is not a field.')
  })

  it.each([
    ['20.', noWord('20.')],
    ['1,84,5', noWord('1,84,5')],
    // Also read as what a debt never has, which says so first.
    ['10%', 'A debt transaction has no item.'],
  ])('cannot read %s, so it is never ready to save', (word, reason) => {
    expect(unreadable(`/debt @ali -500 ${word}`)).toEqual([{ word, reason }])
    expect(read(`/debt @ali -500 ${word}`)).toMatchObject({ cannotSave: reason })
    expect(read(`/debt @ali -500 ${word}`).draft).toBeUndefined()
  })

  it('is refused while a receipt is open, on its category only', () => {
    const receipt = { shopId: 'ak-gaya', eventId: null, personIds: ['wife'], tagIds: [] }
    const reason = 'A receipt holds only what was bought. Close it to type a debt.'
    expect(unreadable('-500 @ali /debt', receipt)).toEqual([{ word: '/debt', reason }])
    expect(read('-500 @ali /debt', receipt)).toMatchObject({ cannotSave: reason })
    expect(read('-500 @ali /debt', receipt).draft).toBeUndefined()
  })

  it('suggests names only for what it may have', () => {
    expect(read('/debt @al').typing).toMatchObject({ list: 'person', text: 'al' })
    expect(read('/debt @ali #ca').typing).toMatchObject({ list: 'tag' })
    expect(read('/debt @ali $ca').typing).toMatchObject({ list: 'wallet' })
    expect(read('/debt').typing).toMatchObject({ list: 'category' })
    for (const text of ['/debt @ali -', '/debt pot', '/debt ^ram', '/debt x2 k', '/debt shop:a']) {
      expect(read(text).typing, text).toBeUndefined()
    }
  })
})

describe('a signed amount on any other line', () => {
  it.each([
    '-500 potato',
    '−500 potato',
    'potato −500',
    'potato +500',
    '/taxi -5',
    '@ali -20+30',
    '$cash > $dollars -5 = 1',
    '$cash > $dollars −5 = 1',
  ])('is refused with a hint: %s', (text) => {
    const [piece] = unreadable(text)
    expect(piece!.word).toMatch(/^[+\-−]/)
    expect(piece!.reason).toBe('A sign is typed only with /debt, such as /debt @ali -500.')
    expect(read(text).draft).toBeUndefined()
  })

  it('leaves a percent off and a sum as they are', () => {
    expect(read('/taxi 100 -10%').draft).toMatchObject({ amount: 9000 })
    expect(read('/taxi 100 −10%').draft).toMatchObject({ amount: 9000 })
    expect(read('/taxi 20+15').draft).toMatchObject({ amount: 3500 })
  })
})
