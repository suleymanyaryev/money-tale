import { describe, expect, it } from 'vitest'
import {
  asQuickLine,
  detailDate,
  impliedRateText,
  pricePerUnitText,
  storedAs,
  type DetailField,
} from './details'
import { readQuickLine } from './quick-line'
import type { ListedTransaction } from './day-cards'

const row: ListedTransaction = {
  id: 't1',
  date: '2026-12-18',
  walletId: 'cash',
  amount: -2000,
  rate: 1,
  categoryId: 'taxi',
  itemId: 'potato',
  productId: null,
  personIds: [],
  tagIds: [],
  eventId: null,
  shopId: null,
  note: 'airport',
  toFinish: 0,
  priceBeforeDiscount: null,
  refund: 0,
  quantity: null,
  unitId: null,
  sizeQuantity: null,
  sizeUnitId: null,
  periodStart: null,
  periodEnd: null,
  originalAmount: null,
  originalCurrency: null,
  createdAt: 't1',
  receiptId: null,
  position: null,
  transferId: null,
}

const stored = (
  field: DetailField,
  changes: Partial<ListedTransaction> = {},
  categoryKind?: 'expense' | 'income' | null,
) => {
  const changed = { ...row, ...changes }
  return storedAs(field, changed, {
    currency: 'TMT',
    mainCurrency: 'TMT',
    categoryKind,
    itemName: changed.itemId ? 'Potato' : undefined,
    productName: changed.productId ? 'Potato bag' : undefined,
    event: undefined,
  })
}

describe('stored as', () => {
  it('says in words what is kept for each field, with no ids', () => {
    expect(stored('item')).toBe('item “Potato”')
    expect(stored('item', { itemId: null })).toBe('none')
    expect(stored('product')).toBe('none')
    expect(stored('product', { productId: 'bag' })).toBe('product “Potato bag”')
    expect(stored('category', {}, 'expense')).toBe('expense category')
    expect(stored('category', { amount: 900_000 }, 'income')).toBe('income category')
    expect(stored('category', { categoryId: null })).toBe('none, counts as money out')
    expect(stored('category', { categoryId: 'transfer' }, null)).toBe(
      'built in, neither expense nor income',
    )
    expect(stored('amount')).toBe('−20.00 TMT, money out')
    expect(stored('amount', { amount: 900_000 })).toBe('+9,000.00 TMT, money in')
    expect(stored('quantity')).toBe('none')
    expect(stored('quantity', { quantity: 1210 })).toBe('1210 thousandths')
    expect(stored('price per unit', { quantity: 1210 })).toBe('worked out, not kept')
    expect(stored('before discount')).toBe('none')
    expect(stored('before discount', { priceBeforeDiscount: -2550 })).toBe('−25.50 TMT')
    expect(stored('period')).toBe('none')
    expect(stored('period', { periodStart: '2026-10', periodEnd: '2026-10' })).toBe(
      'one month, 2026-10',
    )
    expect(stored('period', { periodStart: '2026-06', periodEnd: '2026-11' })).toBe(
      'from 2026-06 to 2026-11',
    )
    expect(stored('original amount')).toBe('none')
    expect(stored('original amount', { originalAmount: -5000, originalCurrency: 'USD' })).toBe(
      '−50.00 USD',
    )
    expect(stored('implied rate')).toBe('worked out, not kept')
    expect(stored('refund')).toBe('none')
    expect(stored('refund', { amount: 2000, refund: 1 })).toBe('money in, expense category')
    expect(stored('wallet')).toBe('TMT')
    expect(stored('date')).toBe('2026-12-18')
    expect(stored('people')).toBe('none')
    expect(stored('people', { personIds: ['wife', 'son'] })).toBe('2 linked')
    expect(stored('tags')).toBe('none')
    expect(stored('tags', { tagIds: ['home-ag', 'gift', 'bribe'] })).toBe('3 linked')
    expect(stored('shop')).toBe('none')
    expect(stored('shop', { shopId: 'ak-gaya' })).toBe('linked')
    expect(stored('note')).toBe('kept as typed, 7 characters')
    expect(stored('note', { note: '' })).toBe('none')
    expect(stored('finish')).toBe('to finish: no')
    expect(stored('finish', { toFinish: 1 })).toBe('to finish: yes')
  })
})

it('says a rate as the main currency for one unit of the other', () => {
  expect(
    storedAs(
      'rate',
      { ...row, rate: 19.5 },
      {
        currency: 'USD',
        mainCurrency: 'TMT',
        categoryKind: undefined,
        itemName: undefined,
        productName: undefined,
        event: undefined,
      },
    ),
  ).toBe('1 USD = 19.5 TMT')
})

const ofEvent = (event?: { startDate: string | null; endDate: string | null }) =>
  storedAs(
    'event',
    { ...row, eventId: event ? 'ramadan' : null },
    {
      currency: 'TMT',
      mainCurrency: 'TMT',
      categoryKind: undefined,
      itemName: undefined,
      productName: undefined,
      event,
    },
  )

describe('stored as for an event', () => {
  it('says none when the transaction has no event', () => {
    expect(ofEvent()).toBe('none')
  })

  it('gives the dates of the event, each optional on its own', () => {
    expect(ofEvent({ startDate: '2026-02-18', endDate: '2026-03-19' })).toBe(
      '2026-02-18 to 2026-03-19',
    )
    expect(ofEvent({ startDate: '2026-02-18', endDate: null })).toBe('from 2026-02-18')
    expect(ofEvent({ startDate: null, endDate: '2026-03-19' })).toBe('until 2026-03-19')
  })

  it('says so when the event has no dates', () => {
    expect(ofEvent({ startDate: null, endDate: null })).toBe('linked, no dates')
  })
})

describe('the price per unit', () => {
  const units = [{ id: 'kg', name: 'kg' }]
  const price = (changes: Partial<ListedTransaction>) =>
    pricePerUnitText({ ...row, amount: -1164, ...changes }, units, 'TMT')

  it('is the amount divided by the quantity, per its unit', () => {
    expect(price({ quantity: 1210, unitId: 'kg' })).toBe('9.62 TMT per kg')
    expect(price({ quantity: 2000 })).toBe('5.82 TMT')
  })

  it('is empty with no quantity', () => {
    expect(price({})).toBe('')
  })
})

const impliedBy = (amount: number, originalAmount: number) =>
  impliedRateText({ ...row, amount, originalAmount, originalCurrency: 'USD' }, 'TMT')

describe('the implied rate', () => {
  it('is what one unit of the original currency cost, from the paid and the original amount', () => {
    expect(impliedBy(-90_000, -5000)).toBe('1 USD = 18 TMT')
    expect(impliedBy(90_000, 5000)).toBe('1 USD = 18 TMT')
    expect(impliedBy(-100_000, -5123)).toBe('1 USD = 19.5198 TMT')
  })

  it('is empty with no original amount', () => {
    expect(impliedRateText(row, 'TMT')).toBe('')
  })
})

describe('as a quick line', () => {
  const names = {
    items: [
      { id: 'potato', name: 'Potato' },
      { id: 'labneh', name: 'Labneh cheese' },
      { id: 'powder', name: 'Washing powder' },
    ],
    products: [
      {
        id: 'persil',
        name: 'Persil 3kg',
        itemId: 'powder',
        unitId: 'unit-pack',
        sizeQuantity: 3000,
        sizeUnitId: 'kg',
      },
      {
        id: 'ariel',
        name: 'Ariel 4 kg',
        itemId: 'powder',
        unitId: null,
        sizeQuantity: null,
        sizeUnitId: null,
      },
    ],
    categories: [
      { id: 'taxi', name: 'Taxi', kind: 'expense' as const },
      { id: 'fruits-veggies', name: 'Fruits & veggies', kind: 'expense' as const },
      { id: 'debt', name: 'Debt', kind: null },
    ],
    wallets: [
      { id: 'cash', name: 'Cash', currency: 'TMT' as const },
      { id: 'home-safe', name: 'Home safe', currency: 'USD' as const },
    ],
    people: [
      { id: 'wife', name: 'Wife' },
      { id: 'my-wife', name: 'My wife' },
    ],
    tags: [
      { id: 'home-ag', name: 'home-ag' },
      { id: 'my-tag', name: 'My tag' },
    ],
    events: [{ id: 'ramadan', name: 'Ramadan 2026' }],
    shops: [{ id: 'ak-gaya', name: 'Ak gaya' }],
    units: [
      { id: 'kg', name: 'kg' },
      { id: 'unit-pack', name: 'pack' },
      { id: 'unit-item', name: 'item' },
    ],
    rates: {
      main: 'TMT' as const,
      entries: [{ currency: 'USD' as const, rate: 19.2, startDate: '2025-01-01' }],
    },
  }
  const readBack = (changes: Partial<ListedTransaction>) => {
    const line = { ...row, ...changes }
    const text = asQuickLine(line, names)
    return {
      text,
      reading: readQuickLine({
        text,
        ...names,
        lastCategories: {},
        lastProductCategories: {},
        lastUnits: {},
        // Deliberately not the line's own day and wallet, so the line has to say them.
        date: '2026-01-01',
        walletId: 'home-safe',
        mainCurrency: 'TMT',
        today: '2026-12-21',
      }),
    }
  }

  it('is written in the shorthand', () => {
    expect(readBack({}).text).toBe('Potato 20.00 /Taxi $Cash date:2026-12-18 ; airport')
  })

  it.each([
    [
      { amount: -195_000, originalAmount: -10_000, originalCurrency: 'USD' as const },
      '/Debt @My_wife -1950.00 $Cash orig:100.00usd #home-ag date:2026-12-18 ; the car',
      { amount: 195_000, direction: 'out', originalAmount: 10_000, originalCurrency: 'USD' },
    ],
    [
      { amount: 20_050 },
      '/Debt @My_wife +200.50 $Cash #home-ag date:2026-12-18 ; the car',
      { amount: 20_050, direction: 'in', originalAmount: null, originalCurrency: null },
    ],
  ])('writes a debt transaction with its sign, and reads it back: %j', (changes, line, amounts) => {
    const { text, reading } = readBack({
      categoryId: 'debt',
      itemId: null,
      personIds: ['my-wife'],
      tagIds: ['home-ag'],
      note: 'the car',
      ...changes,
    })
    expect(text).toBe(line)
    expect(reading.draft).toMatchObject({
      ...amounts,
      categoryId: 'debt',
      walletId: 'cash',
      personIds: ['my-wife'],
      tagIds: ['home-ag'],
      date: '2026-12-18',
      note: 'the car',
      toFinish: false,
    })
  })

  it('reads back to the same fields', () => {
    const { reading } = readBack({})

    expect(reading.cannotSave).toBeUndefined()
    expect(reading.draft).toEqual({
      kind: 'transaction',
      date: '2026-12-18',
      walletId: 'cash',
      amount: 2000,
      categoryId: 'taxi',
      itemId: 'potato',
      productId: null,
      personIds: [],
      tagIds: [],
      eventId: null,
      shopId: null,
      note: 'airport',
      toFinish: false,
      priceBeforeDiscount: null,
      refund: false,
      rate: null,
      quantity: null,
      unitId: null,
      sizeQuantity: null,
      sizeUnitId: null,
      periodStart: null,
      periodEnd: null,
      originalAmount: null,
      originalCurrency: null,
    })
  })

  it('writes the paid amount and never the price per unit it was typed with', () => {
    const { draft } = readQuickLine({
      text: 'potato x1.21 kg *9.62',
      ...names,
      lastCategories: {},
      lastProductCategories: {},
      lastUnits: {},
      date: '2026-12-18',
      walletId: 'cash',
      mainCurrency: 'TMT',
      today: '2026-12-21',
    })
    const { text, reading } = readBack({
      quantity: draft!.quantity,
      unitId: draft!.unitId,
      amount: -draft!.amount,
    })

    expect(text).toBe('Potato x1.21 kg 11.64 /Taxi $Cash date:2026-12-18 ; airport')
    expect(reading.draft).toMatchObject({ amount: 1164, quantity: 1210, unitId: 'kg' })
  })

  it('writes the event and the shop after the tags, and reads back to the same ones', () => {
    const { text, reading } = readBack({ eventId: 'ramadan', shopId: 'ak-gaya' })

    expect(text).toBe(
      'Potato 20.00 /Taxi $Cash ^Ramadan_2026 shop:Ak_gaya date:2026-12-18 ; airport',
    )
    expect(reading.cannotSave).toBeUndefined()
    expect(reading.draft).toMatchObject({ eventId: 'ramadan', shopId: 'ak-gaya' })
  })

  it('writes a receipt line as the single line that would store the same fields', () => {
    const { text, reading } = readBack({
      receiptId: 'r1',
      position: 2,
      personIds: ['wife'],
      tagIds: ['home-ag'],
      eventId: 'ramadan',
      shopId: 'ak-gaya',
    })

    expect(text).toBe(
      'Potato 20.00 /Taxi $Cash @Wife #home-ag ^Ramadan_2026 shop:Ak_gaya date:2026-12-18 ; airport',
    )
    expect(reading.draft).toEqual({
      kind: 'transaction',
      date: '2026-12-18',
      walletId: 'cash',
      amount: 2000,
      categoryId: 'taxi',
      itemId: 'potato',
      productId: null,
      personIds: ['wife'],
      tagIds: ['home-ag'],
      eventId: 'ramadan',
      shopId: 'ak-gaya',
      note: 'airport',
      toFinish: false,
      priceBeforeDiscount: null,
      refund: false,
      rate: null,
      quantity: null,
      unitId: null,
      sizeQuantity: null,
      sizeUnitId: null,
      periodStart: null,
      periodEnd: null,
      originalAmount: null,
      originalCurrency: null,
    })
  })

  it('writes the tags after the people, and reads back to the same tags', () => {
    const { text, reading } = readBack({ personIds: ['wife'], tagIds: ['my-tag', 'home-ag'] })

    expect(text).toBe('Potato 20.00 /Taxi $Cash @Wife #My_tag #home-ag date:2026-12-18 ; airport')
    expect(reading.cannotSave).toBeUndefined()
    expect(reading.draft?.tagIds).toEqual(['my-tag', 'home-ag'])
  })

  it('writes the people before the date and the note, and reads back to the same people', () => {
    const { text, reading } = readBack({ personIds: ['my-wife', 'wife'] })

    expect(text).toBe('Potato 20.00 /Taxi $Cash @My_wife @Wife date:2026-12-18 ; airport')
    expect(reading.cannotSave).toBeUndefined()
    expect(reading.draft?.personIds).toEqual(['my-wife', 'wife'])
  })

  it('reads back money in, names of several words, to finish and a year ago', () => {
    const { text, reading } = readBack({
      amount: 123_456,
      itemId: 'labneh',
      categoryId: 'fruits-veggies',
      walletId: 'home-safe',
      rate: 19.2,
      date: '2025-02-03',
      toFinish: 1,
      note: 'a; b',
    })

    expect(text).toContain('/Fruits_&_veggies $Home_safe ')
    expect(reading.draft).toEqual({
      kind: 'transaction',
      date: '2025-02-03',
      walletId: 'home-safe',
      amount: 123_456,
      categoryId: 'fruits-veggies',
      itemId: 'labneh',
      productId: null,
      personIds: [],
      tagIds: [],
      eventId: null,
      shopId: null,
      note: 'a; b',
      toFinish: true,
      priceBeforeDiscount: null,
      refund: false,
      rate: null,
      quantity: null,
      unitId: null,
      sizeQuantity: null,
      sizeUnitId: null,
      periodStart: null,
      periodEnd: null,
      originalAmount: null,
      originalCurrency: null,
    })
  })

  it('writes the product in the place of its item, and reads back to both', () => {
    const { text, reading } = readBack({
      itemId: 'powder',
      productId: 'persil',
      quantity: 1000,
      unitId: 'unit-pack',
      sizeQuantity: 3000,
      sizeUnitId: 'kg',
    })
    expect(text).toBe('Persil 3kg x1 pack (3 kg) 20.00 /Taxi $Cash date:2026-12-18 ; airport')
    expect(reading.draft).toMatchObject({
      itemId: 'powder',
      productId: 'persil',
      quantity: 1000,
      unitId: 'unit-pack',
      sizeQuantity: 3000,
      sizeUnitId: 'kg',
    })
  })

  it('reads back a product with a number and a unit in its name', () => {
    const { text, reading } = readBack({ itemId: 'powder', productId: 'ariel', quantity: 1000 })
    expect(text).toBe('Ariel 4 kg x1 20.00 /Taxi $Cash date:2026-12-18 ; airport')
    expect(reading.draft).toMatchObject({
      itemId: 'powder',
      productId: 'ariel',
      quantity: 1000,
      unitId: null,
      amount: 2000,
    })
    expect(readBack({ itemId: 'powder', productId: 'ariel' }).reading.draft).toMatchObject({
      productId: 'ariel',
      quantity: null,
      amount: 2000,
    })
  })

  it.each([
    [{ quantity: 2000 }, 'x2'],
    [{ quantity: 1210, unitId: 'kg' }, 'x1.21 kg'],
    [{ quantity: 2000, unitId: 'unit-pack' }, 'x2 pack'],
    [
      {
        quantity: 2000,
        unitId: 'unit-pack',
        sizeQuantity: 40_000,
        sizeUnitId: 'unit-item',
      },
      'x2 pack (40 item)',
    ],
  ])('writes the quantity %j as %s, and reads back to the same one', (quantity, written) => {
    const { text, reading } = readBack(quantity)
    expect(text).toBe(`Potato ${written} 20.00 /Taxi $Cash date:2026-12-18 ; airport`)
    expect(reading.cannotSave).toBeUndefined()
    expect(reading.draft).toMatchObject({ itemId: 'potato', amount: 2000, ...quantity })

    const withoutItem = readBack({ ...quantity, itemId: null }).reading
    expect(withoutItem.draft).toMatchObject({ itemId: null, amount: 2000, ...quantity })
  })

  it.each([
    ['money out', -2000, -2550],
    ['money in', 2000, 2550],
  ])(
    'writes was: after the amount for %s, and reads back to the same price',
    (_name, amount, priceBeforeDiscount) => {
      const { text, reading } = readBack({ amount, priceBeforeDiscount })

      expect(text).toBe('Potato 20.00 was:25.50 /Taxi $Cash date:2026-12-18 ; airport')
      expect(reading.cannotSave).toBeUndefined()
      expect(reading.draft).toMatchObject({ amount: 2000, priceBeforeDiscount: 2550 })
    },
  )

  it.each([
    [{ periodStart: '2026-10', periodEnd: '2026-10' }, 'period:2026-10'],
    [{ periodStart: '2026-06', periodEnd: '2026-11' }, 'period:2026-06..2026-11'],
  ])('writes the period %j as %s after was:, and reads back to the same one', (period, written) => {
    const { text, reading } = readBack({ ...period, priceBeforeDiscount: -2550 })

    expect(text).toBe(`Potato 20.00 was:25.50 ${written} /Taxi $Cash date:2026-12-18 ; airport`)
    expect(reading.cannotSave).toBeUndefined()
    expect(reading.draft).toMatchObject({ ...period, amount: 2000, priceBeforeDiscount: 2550 })
  })

  it.each([
    ['money out', -90_000, -5000],
    ['money in', 90_000, 5000],
  ])('writes orig: after was: for %s, and reads back to the same', (_name, amount, original) => {
    const { text, reading } = readBack({
      amount,
      priceBeforeDiscount: amount * 2,
      originalAmount: original,
      originalCurrency: 'USD',
    })

    expect(text).toBe(
      'Potato 900.00 was:1800.00 orig:50.00usd /Taxi $Cash date:2026-12-18 ; airport',
    )
    expect(reading.cannotSave).toBeUndefined()
    expect(reading.draft).toMatchObject({
      amount: 90_000,
      priceBeforeDiscount: 180_000,
      originalAmount: 5000,
      originalCurrency: 'USD',
    })
  })

  it('writes !refund after the amounts, and reads back to a refund of the same amount', () => {
    const { text, reading } = readBack({ amount: 2000, priceBeforeDiscount: 2550, refund: 1 })

    expect(text).toBe('Potato 20.00 was:25.50 !refund /Taxi $Cash date:2026-12-18 ; airport')
    expect(reading.cannotSave).toBeUndefined()
    expect(reading.draft).toMatchObject({
      refund: true,
      amount: 2000,
      priceBeforeDiscount: 2550,
      categoryId: 'taxi',
    })
  })

  it('writes a rate that is not the one of the list for its date, and reads back to the same one', () => {
    const dollars = { walletId: 'home-safe', rate: 19.5 }
    const { text, reading } = readBack({ ...dollars, priceBeforeDiscount: -2550 })

    expect(text).toBe('Potato 20.00 was:25.50 rate:19.5 /Taxi $Home_safe date:2026-12-18 ; airport')
    expect(reading.cannotSave).toBeUndefined()
    expect(reading.draft).toMatchObject({ rate: 19.5, amount: 2000, walletId: 'home-safe' })

    const listed = readBack({ ...dollars, rate: 19.2 })
    expect(listed.text).toBe('Potato 20.00 /Taxi $Home_safe date:2026-12-18 ; airport')
    expect(listed.reading.draft).toMatchObject({ rate: null })
  })

  it('leaves out what the transaction does not have, and reads back as to finish', () => {
    const { text, reading } = readBack({ itemId: null, categoryId: null, note: '', toFinish: 1 })

    expect(text).toBe('20.00 $Cash date:2026-12-18 ?')
    expect(reading.draft).toMatchObject({
      itemId: null,
      categoryId: null,
      note: '',
      toFinish: true,
    })
  })
})

describe('the date', () => {
  it('is written with its weekday and year', () => {
    expect(detailDate('2026-12-18')).toMatch(/^Fri,? 18 Dec 2026$/)
  })
})
