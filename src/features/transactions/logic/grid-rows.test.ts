import { describe, expect, it } from 'vitest'
import { followHeader, gridRows, receiptRows, repeated, savedRow, type EmptyRow } from './grid-rows'

const saved = {
  id: 't1',
  date: '2026-12-10',
  walletId: 'card',
  amount: -500,
  rate: 19.5,
  rateTyped: 1,
  categoryId: 'taxi',
  itemId: 'potato',
  productId: 'potato-bag',
  personIds: ['wife'],
  tagIds: ['gift'],
  eventId: 'ramadan',
  shopId: 'ak-gaya',
  note: 'x',
  toFinish: 1,
  priceBeforeDiscount: -600,
  refund: 0,
  quantity: null,
  unitId: null,
  sizeQuantity: null,
  sizeUnitId: null,
  periodStart: null,
  periodEnd: null,
  originalAmount: -5000,
  originalCurrency: 'USD' as const,
  createdAt: 'a',
  receiptId: null,
  position: null,
  transferId: null,
}
const top = { date: '2026-12-18', walletId: 'cash' }
const empty = { itemId: null, amount: null, categoryId: null, note: '' }

describe('the rows of the grid', () => {
  it('follow the order of just entered, with saved rows and empty rows between each other', () => {
    const rows = gridRows(
      ['t1', 'empty-1', 't2'],
      [saved, { ...saved, id: 't2' }],
      { 'empty-1': empty },
      top,
    )

    expect(rows.map(({ id, saved }) => [id, saved])).toEqual([
      ['t1', true],
      ['empty-1', false],
      ['t2', true],
    ])
  })

  it('show a transfer as one row, in the place of its out half', () => {
    const half = { ...saved, id: 'out', categoryId: 'transfer', transferId: 'transfer-1' }
    const into = { ...half, id: 'into', amount: 500 }
    const fee = { ...half, id: 'fee', categoryId: 'commission', amount: -5 }
    const rows = gridRows(['t1', 'out', 'a'], [fee, into, half, saved], { a: empty }, top)

    expect(rows.map(({ id }) => id)).toEqual(['t1', 'out', 'a'])
    expect(rows[1]).toMatchObject({
      amount: -500,
      categoryId: null,
      transfer: { out: half, into, fee },
    })
  })

  it('show a saved transaction as it is stored', () => {
    expect(gridRows(['t1'], [saved], {}, top)).toEqual([
      {
        id: 't1',
        saved: true,
        date: '2026-12-10',
        createdAt: 'a',
        itemId: 'potato',
        productId: 'potato-bag',
        amount: -500,
        categoryId: 'taxi',
        walletId: 'card',
        personIds: ['wife'],
        tagIds: ['gift'],
        eventId: 'ramadan',
        shopId: 'ak-gaya',
        note: 'x',
        toFinish: true,
        priceBeforeDiscount: -600,
        refund: false,
        rate: 19.5,
        rateTyped: true,
        quantity: null,
        unitId: null,
        sizeQuantity: null,
        sizeUnitId: null,
        periodStart: null,
        periodEnd: null,
        originalAmount: -5000,
        originalCurrency: 'USD',
      },
    ])
  })

  it('give an empty row the date and wallet at the top unless it has its own wallet', () => {
    const rows = gridRows(['a', 'b'], [], { a: empty, b: { ...empty, walletId: 'card' } }, top)

    expect(rows[0]).toMatchObject({ date: '2026-12-18', walletId: 'cash', amount: null })
    expect(rows[1]).toMatchObject({ walletId: 'card' })
  })

  it('keep the date and the finish mark an empty row was given in the More cell', () => {
    const rows = gridRows(['a'], [], { a: { ...empty, date: '2026-12-01', toFinish: true } }, top)

    expect(rows[0]).toMatchObject({ date: '2026-12-01', toFinish: true })
  })

  it('give an empty row no price before discount, unless it was given one', () => {
    const given = { ...empty, priceBeforeDiscount: 600 }
    const rows = gridRows(['a', 'b'], [], { a: empty, b: given }, top)

    expect(rows.map(({ priceBeforeDiscount }) => priceBeforeDiscount)).toEqual([null, 600])
  })

  it('give an empty row no original amount, unless it was given one', () => {
    const given = { ...empty, originalAmount: 5000, originalCurrency: 'USD' as const }
    const rows = gridRows(['a', 'b'], [], { a: empty, b: given }, top)

    expect(rows[0]).toMatchObject({ originalAmount: null, originalCurrency: null })
    expect(rows[1]).toMatchObject({ originalAmount: 5000, originalCurrency: 'USD' })
  })

  it('keep the refund mark of a saved row, and the one an empty row was given', () => {
    const back = { ...saved, amount: 500, refund: 1 }
    const rows = gridRows(['t1', 'a'], [back], { a: { ...empty, refund: true } }, top)

    expect(rows.map(({ refund }) => refund)).toEqual([true, true])
  })

  it('give an empty row no people', () => {
    expect(gridRows(['a'], [], { a: empty }, top)[0]?.personIds).toEqual([])
  })

  it('give an empty row no tags', () => {
    expect(gridRows(['a'], [], { a: empty }, top)[0]?.tagIds).toEqual([])
  })

  it('give an empty row no event and no shop', () => {
    expect(gridRows(['a'], [], { a: empty }, top)[0]).toMatchObject({ eventId: null, shopId: null })
  })

  it('keep the people, tags, event and shop an empty row was given', () => {
    const given = { ...empty, personIds: ['wife'], tagIds: ['gift'], eventId: 'eid', shopId: 'ak' }
    expect(gridRows(['a'], [], { a: given }, top)[0]).toMatchObject({
      personIds: ['wife'],
      tagIds: ['gift'],
      eventId: 'eid',
      shopId: 'ak',
    })
  })

  it('leave out an id that is not found yet', () => {
    expect(gridRows(['t1', 'unknown'], [saved], {}, top)).toHaveLength(1)
  })
})

describe('the rows of the grid while a receipt is open', () => {
  const line = { ...saved, receiptId: 'r1', position: 1 }

  it('are its lines, then its rows that are not saved, and nothing of just entered', () => {
    const rows = receiptRows(
      'r1',
      ['t9', 'single', 'new'],
      [line, { ...line, id: 't2', position: 2 }],
      { single: empty, new: { ...empty, onReceipt: true } },
      top,
    )
    expect(rows.map(({ id, saved: isSaved }) => [id, isSaved])).toEqual([
      ['t1', true],
      ['t2', true],
      ['new', false],
    ])
  })

  it('give a row that is not saved the people, tags, event and shop of the receipt, unless it has its own', () => {
    const receipt = { ...top, personIds: ['wife'], tagIds: ['gift'], eventId: 'eid', shopId: 'ak' }
    const own = { personIds: [], tagIds: ['work'], eventId: null }
    const rows = receiptRows(
      null,
      ['a', 'b'],
      [],
      { a: { ...empty, onReceipt: true }, b: { ...empty, onReceipt: true, ...own } },
      receipt,
    )
    expect(rows[0]).toMatchObject({
      personIds: ['wife'],
      tagIds: ['gift'],
      eventId: 'eid',
      shopId: 'ak',
    })
    expect(rows[1]).toMatchObject(own)
  })

  it('leave out the lines of the receipt that was open before, still there for a moment', () => {
    expect(receiptRows('r2', [], [line], {}, top)).toEqual([])
    expect(receiptRows(null, [], [line], {}, top)).toEqual([])
  })

  it('show a row just saved once, under its old id until it is swapped', () => {
    const rows = receiptRows(
      'r1',
      ['new'],
      [line],
      { new: { ...empty, onReceipt: true, savedAs: 't1' } },
      top,
    )
    expect(rows.map(({ id }) => id)).toEqual(['new'])
  })
})

describe('a repeated row', () => {
  it('copies all of a single row but its quantity, amount, note and price before discount', () => {
    const packs = {
      quantity: 2000,
      unitId: 'unit-pack',
      sizeQuantity: 40_000,
      sizeUnitId: 'unit-item',
    }
    const product = { itemId: 'powder', productId: 'persil' }
    expect(repeated(savedRow({ ...saved, ...packs, ...product }), false)).toEqual({
      ...packs,
      ...product,
      quantity: null,
      amount: null,
      categoryId: 'taxi',
      walletId: 'card',
      personIds: ['wife'],
      tagIds: ['gift'],
      eventId: 'ramadan',
      note: '',
      toFinish: true,
      date: '2026-12-10',
      shopId: 'ak-gaya',
      onReceipt: false,
    })
  })

  it('leaves the date and the shop of a receipt line to the receipt', () => {
    const copy = repeated(savedRow(saved), true)
    expect(copy).toMatchObject({ onReceipt: true, itemId: 'potato', walletId: 'card' })
    expect(copy).not.toHaveProperty('date')
    expect(copy).not.toHaveProperty('shopId')
  })

  it('keeps what the line dropped or replaced, not what the receipt has', () => {
    const receipt = { ...top, personIds: ['wife'], tagIds: ['gift'], eventId: 'eid' }
    const line = { ...saved, personIds: [], tagIds: ['work'], eventId: null }
    const copy = repeated(savedRow(line), true)
    expect(receiptRows(null, ['a'], [], { a: copy }, receipt)[0]).toMatchObject({
      personIds: [],
      tagIds: ['work'],
      eventId: null,
      walletId: 'card',
    })
  })
})

describe('a row that is not saved yet, when the header changes', () => {
  const old = { ...savedRow(saved), eventId: null, tagIds: ['gift', 'home-ag'] }

  it('takes a new wallet and event where it has the old ones, also none', () => {
    const row = { ...empty, walletId: 'card', eventId: null }
    expect(followHeader(row, old, { walletId: 'cash' })).toEqual({ ...row, walletId: 'cash' })
    expect(followHeader(row, old, { eventId: 'ramadan' })).toEqual({ ...row, eventId: 'ramadan' })
  })

  it('keeps its own wallet and event', () => {
    const row = { ...empty, walletId: 'dollars', eventId: 'ramadan' }
    expect(followHeader(row, old, { walletId: 'cash', eventId: 'renovation' })).toEqual(row)
  })

  it('takes tags and people one by one, keeping one of its own and one it dropped', () => {
    const row = { ...empty, tagIds: ['gift', 'own'], personIds: ['wife', 'son'] }
    expect(
      followHeader(row, old, { tagIds: ['home-ag', 'work'], personIds: ['son', 'mom'] }),
    ).toEqual({ ...row, tagIds: ['own', 'work'], personIds: ['son', 'mom'] })
  })

  it('still follows the header for what it was not given', () => {
    const change = { walletId: 'cash', eventId: 'ramadan', tagIds: ['work'], personIds: ['son'] }
    const row: EmptyRow = empty
    expect(followHeader(row, old, change)).toEqual(empty)
  })
})
