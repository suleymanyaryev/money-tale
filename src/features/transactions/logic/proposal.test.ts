import { describe, expect, it } from 'vitest'
import type { PrintedLine, Reading } from '@/shared/receipt-reading/reading'
import {
  nextToCheck,
  proposalGridRows,
  proposedFields,
  proposedHeader,
  type EarlierLine,
  type ProposalRow,
} from './proposal'
import { reasonsLeft } from './row-reasons'

const lists = {
  items: [
    { id: 'milk', name: 'Milk' },
    { id: 'powder', name: 'Washing powder' },
  ],
  products: [
    {
      id: 'persil',
      name: 'Persil 3kg',
      itemId: 'powder',
      unitId: null,
      sizeQuantity: null,
      sizeUnitId: null,
    },
  ],
  categories: [
    { id: 'food', name: 'Food', archived: 0 },
    { id: 'gym', name: 'Gym', archived: 1 },
    { id: 'debt', name: 'Debt', archived: 0 },
    { id: 'transfer', name: 'Transfer', archived: 0 },
    { id: 'correction', name: 'Correction', archived: 0 },
    { id: 'gifts-out', name: 'Gifts', path: 'Family/Gifts', archived: 0 },
    { id: 'gifts-in', name: 'Gifts', path: 'income/Gifts', archived: 0 },
  ],
  units: [
    { id: 'kg', name: 'kg' },
    { id: 'g', name: 'g' },
    { id: 'unit-pack', name: 'pack' },
  ],
  shops: [{ id: 'ak-gaya', name: 'Ak gaya' }],
}
const top = { date: '2026-12-18', walletId: 'cash' }

const line = (extra: Partial<PrintedLine> = {}): PrintedLine => ({
  printed_text: 'SUT 1L',
  quantity: null,
  unit: null,
  size: null,
  unit_price: null,
  amount: '12.00',
  discount: null,
  price_before_discount: null,
  unsure: [],
  suggestion: null,
  ...extra,
})
const reading = (extra: Partial<Reading> = {}): Reading => ({
  shop: null,
  date: null,
  total: null,
  lines: [],
  receipt_discount: null,
  unplaced: [],
  unsure: [],
  ...extra,
})

const headerOf = (extra: Partial<Reading>) => proposedHeader(reading(extra), lists.shops, top)
const rowOf = (extra: Partial<PrintedLine>) => proposedFields(line(extra), lists, [])
const reasonsOf = ({ reasons }: Pick<ProposalRow, 'reasons'>) => reasons.map(({ text }) => text)

describe('the header of a proposal', () => {
  it('has the shop, the date and the printed total as read, and the wallet of the add pane', () => {
    expect(headerOf({ shop: 'AK GAYA', date: '2026-12-15', total: '1 234,50' })).toEqual({
      shopId: 'ak-gaya',
      date: '2026-12-15',
      printedTotal: 123_450,
      walletId: 'cash',
      eventId: null,
      personIds: [],
      tagIds: [],
      note: '',
    })
  })

  it('has the date of the add pane, no shop and no total when none was read', () => {
    expect(headerOf({})).toMatchObject({
      shopId: null,
      date: '2026-12-18',
      printedTotal: null,
    })
  })

  it('has a shop that is not in the list as a new name that waits', () => {
    expect(headerOf({ shop: ' Yimpaş ' })).toMatchObject({
      shopId: 'new:shop:yimpaş',
      newNames: [{ list: 'shop', name: 'Yimpaş', id: 'new:shop:yimpaş' }],
    })
  })

  it.each(['-Yimpaş', 'Yim_paş', '***', ' '])('has no shop for the printed name “%s”', (shop) => {
    const header = headerOf({ shop })
    expect(header.shopId).toBeNull()
    expect(header).not.toHaveProperty('newNames')
  })

  it('has no printed total of zero or below', () => {
    expect(headerOf({ total: '0.00' }).printedTotal).toBeNull()
    expect(headerOf({ total: '-5.00' }).printedTotal).toBeNull()
  })
})

describe('the item, product and category of a proposed row', () => {
  it('are those of the suggestion that are in the lists', () => {
    expect(
      rowOf({ suggestion: { item: 'washing powder', product: 'PERSIL 3KG', category: 'food' } }),
    ).toMatchObject({ itemId: 'powder', productId: 'persil', categoryId: 'food' })
  })

  it('leave out a product of another item', () => {
    expect(
      rowOf({ suggestion: { item: 'Milk', product: 'Persil 3kg', category: null } }),
    ).toMatchObject({ itemId: 'milk', productId: null })
  })

  it.each([null, 'Soap'])('take a product with its own item when the item is %s', (item) => {
    expect(rowOf({ suggestion: { item, product: 'Persil 3kg', category: null } })).toMatchObject({
      itemId: 'powder',
      productId: 'persil',
    })
  })

  it.each([
    ['Food', 'food'],
    ['Foo', null],
    ['Gym', null],
    ['Debt', null],
    ['Transfer', null],
    ['Correction', null],
    ['Gifts', null],
    ['family/gifts', 'gifts-out'],
    ['Nothing', null],
  ])('read the category %s as %s', (category, id) => {
    expect(rowOf({ suggestion: { item: null, product: null, category } }).categoryId).toBe(id)
  })
})

describe('a proposed row with no item of the lists', () => {
  it('has its printed text as a new item name that waits', () => {
    expect(
      rowOf({
        printed_text: 'ÇÖREK_AK 400G',
        suggestion: { item: 'Bread', product: null, category: null },
      }),
    ).toMatchObject({
      printedText: 'ÇÖREK_AK 400G',
      itemId: 'new:item:çörek ak 400g',
      newNames: [{ list: 'item', name: 'ÇÖREK AK 400G', id: 'new:item:çörek ak 400g' }],
      reasons: [{ text: 'The item is new.' }],
    })
  })

  it('takes the item that has the printed text as its name', () => {
    const row = rowOf({ printed_text: 'MILK' })
    expect(row.itemId).toBe('milk')
    expect(row).not.toHaveProperty('newNames')
  })

  it.each(['4600 1234', '___', 'persil 3KG'])(
    'has no item when “%s” cannot be a name',
    (printed_text) => {
      const row = rowOf({ printed_text })
      expect(row).toMatchObject({
        printedText: printed_text,
        itemId: null,
        reasons: [{ text: 'No item could be proposed.' }],
      })
      expect(row).not.toHaveProperty('newNames')
    },
  )
})

describe('the numbers of a proposed row', () => {
  it('are those printed, with the unit price kept beside them', () => {
    expect(rowOf({ quantity: '0,456', unit: 'KG', unit_price: '35.40' })).toMatchObject({
      quantity: 456,
      unitId: 'kg',
      amount: 1200,
      priceBeforeDiscount: null,
      unitPrice: 3540,
    })
  })

  it('are unsigned when printed with a minus', () => {
    expect(rowOf({ quantity: '-2', unit_price: '-6.00', amount: '-12.00' })).toMatchObject({
      quantity: 2000,
      amount: 1200,
      unitPrice: 600,
    })
  })

  it('have no quantity when none or zero is printed', () => {
    expect(rowOf({}).quantity).toBeNull()
    expect(rowOf({ quantity: '0' }).quantity).toBeNull()
  })

  it('leave out a unit that is none of the lists, and its size', () => {
    expect(rowOf({ quantity: '2', unit: 'şt', size: '200 g' })).toMatchObject({
      quantity: 2000,
      unitId: null,
      sizeQuantity: null,
      sizeUnitId: null,
    })
  })

  it('have the size of a counted unit when its own unit is in the lists', () => {
    expect(rowOf({ unit: 'pack', size: '200 G' })).toMatchObject({
      unitId: 'unit-pack',
      sizeQuantity: 200_000,
      sizeUnitId: 'g',
    })
    expect(rowOf({ unit: 'pack', size: '1.5 л' }).sizeQuantity).toBeNull()
    expect(rowOf({ unit: 'kg', size: '200 g' }).sizeQuantity).toBeNull()
  })

  it.each(['3,90', '-3,90'])('take the discount %s off the printed amount', (discount) => {
    expect(rowOf({ amount: '12.00', discount })).toMatchObject({
      amount: 810,
      priceBeforeDiscount: 1200,
    })
  })

  it.each(['0.00', '12.00', '15.00', '10%'])('have no discount of %s', (discount) => {
    expect(rowOf({ amount: '12.00', discount })).toMatchObject({
      amount: 1200,
      priceBeforeDiscount: null,
    })
  })
})

describe('the proposal in the grid', () => {
  it('has the wallet, the people, the tags, the event and the shop of its header', () => {
    const header = headerOf({ shop: 'New' })
    const shown = proposalGridRows(
      { ...header, personIds: ['wife'], tagIds: ['gift'], eventId: 'ramadan' },
      [{ ...rowOf({}), id: 'a' }],
    )

    expect(shown).toMatchObject([
      {
        id: 'a',
        saved: false,
        proposed: true,
        date: '2026-12-18',
        walletId: 'cash',
        personIds: ['wife'],
        tagIds: ['gift'],
        eventId: 'ramadan',
        newNames: [{ list: 'item', name: 'SUT 1L' }],
      },
    ])
  })
})

const earlier = (extra: Partial<EarlierLine> = {}): EarlierLine => ({
  printedText: 'sut  1l',
  itemId: 'powder',
  productId: 'persil',
  categoryId: 'food',
  unitId: 'unit-pack',
  sizeQuantity: 3000,
  sizeUnitId: 'kg',
  ...extra,
})
const matched = (printed: Partial<PrintedLine>, ...found: EarlierLine[]) =>
  proposedFields(line(printed), lists, found)
const noSize = { sizeQuantity: null, sizeUnitId: null }

describe('a line that the shop printed before', () => {
  it('has what the newest such transaction has, with its own numbers, and needs no look', () => {
    const printed = {
      quantity: '2',
      amount: '30.00',
      suggestion: { item: 'Milk', product: null, category: null },
    }
    const row = matched(printed, earlier(), earlier({ itemId: 'milk', productId: null }))

    expect(row).toMatchObject({
      itemId: 'powder',
      productId: 'persil',
      categoryId: 'food',
      unitId: 'unit-pack',
      sizeQuantity: 3000,
      sizeUnitId: 'kg',
      quantity: 2000,
      amount: 3000,
      reasons: [],
    })
    expect(row).not.toHaveProperty('newNames')
  })

  it('has its unit and size also with no quantity', () => {
    expect(matched({}, earlier())).toMatchObject({
      quantity: null,
      unitId: 'unit-pack',
      sizeUnitId: 'kg',
    })
  })

  it('needs no look for a printed unit that is not in the lists, as it has that of the match', () => {
    expect(matched({ unit: 'şt' }, earlier()).reasons).toEqual([])
  })

  it('is marked with the earlier text when it is only near', () => {
    const row = matched({ printed_text: 'SUD 1L' }, earlier())
    expect(row).toMatchObject({ itemId: 'powder', unitId: 'unit-pack' })
    expect(reasonsOf(row)).toEqual(['Only a near match: “sut  1l”.'])
  })

  it.each([
    ['item', { itemId: 'gone' }, { itemId: null, productId: null, categoryId: 'food' }],
    ['product', { productId: 'gone' }, { itemId: 'powder', productId: null }],
    ['archived category', { categoryId: 'gym' }, { itemId: 'powder', categoryId: null }],
    ['unit', { unitId: 'gone' }, { itemId: 'powder', unitId: null, ...noSize }],
    ['unit of the size', { sizeUnitId: 'gone' }, { unitId: 'unit-pack', ...noSize }],
  ])('is marked and filled without the %s that is gone', (_, gone, filled) => {
    const row = matched({}, earlier(gone))
    expect(row).toMatchObject(filled)
    expect(reasonsOf(row)).toEqual(['Only a part of the earlier row could be used.'])
  })

  it('says once that a part is missing, until each such cell was edited', () => {
    const row = matched({}, earlier({ categoryId: 'gym', unitId: 'gone' }))
    const shown = (reasons = row.reasons) =>
      proposalGridRows(headerOf({}), [{ ...row, reasons, id: 'a' }])[0]!.reasons

    expect(shown()).toEqual(['Only a part of the earlier row could be used.'])
    const left = reasonsLeft(row.reasons, 'category', { categoryId: 'food' }, false)
    expect(shown(left)).toHaveLength(1)
    expect(reasonsLeft(left, 'unit', { unitId: 'kg' }, false)).toEqual([])
  })
})

/** Why a line that has a match is marked. */
const known = (extra: Partial<PrintedLine>) => reasonsOf(matched(extra, earlier()))

describe('a proposed row is marked', () => {
  it('when no earlier line matches, with the suggestion of the reader', () => {
    const row = rowOf({ suggestion: { item: 'Milk', product: null, category: 'Food' } })
    expect(row).toMatchObject({ itemId: 'milk', categoryId: 'food' })
    expect(reasonsOf(row)).toEqual(['No earlier match.'])
  })

  it('when its printed unit is none of the lists', () => {
    expect(reasonsOf(rowOf({ unit: ' şt ' }))).toEqual([
      'The item is new.',
      '“şt” is none of your units.',
    ])
  })

  it('when quantity times unit price is not the amount before the discount', () => {
    expect(known({ quantity: '2', unit_price: '6.25', amount: '12.00' })).toEqual([
      'Quantity times unit price is 12.50, but 12.00 is printed.',
    ])
    expect(known({ quantity: '2', unit_price: '6.00', amount: '12.00', discount: '2.00' })).toEqual(
      [],
    )
  })

  it.each([
    ['16.13', 0],
    ['16.15', 0],
    ['16.12', 1],
    ['16.16', 1],
  ])('when the numbers are more than one minor unit apart, as with %s', (amount, count) => {
    expect(known({ quantity: '0.456', unit_price: '35.40', amount })).toHaveLength(count)
  })

  it.each([{ quantity: '2' }, { unit_price: '5.00' }, { quantity: '0', unit_price: '5.00' }])(
    'but not for %o, which has no product',
    (numbers) => {
      expect(known(numbers)).toEqual([])
    },
  )

  it('when it was printed with a minus', () => {
    expect(known({ quantity: '-1', unit_price: '12.00', amount: '-12.00' })).toEqual([
      'Printed with a minus: type !refund in More, or delete the row.',
    ])
  })

  it.each([
    ['printed_text', 'printed text'],
    ['quantity', 'quantity'],
    ['unit', 'unit'],
    ['size', 'size'],
    ['unit_price', 'unit price'],
    ['amount', 'amount'],
    ['discount', 'discount'],
  ])('when the reader was not sure of its %s', (unsure, words) => {
    expect(known({ unsure: [unsure, unsure] })).toEqual([
      `The reader was not sure of the ${words}.`,
    ])
  })

  it('with every reason it has', () => {
    const printed = { printed_text: 'SUD 1L', amount: '-12.00', unsure: ['amount', 'something'] }
    expect(known(printed)).toEqual([
      'Only a near match: “sut  1l”.',
      'Printed with a minus: type !refund in More, or delete the row.',
      'The reader was not sure of the amount.',
    ])
  })
})

describe('an edit takes away the reasons about', () => {
  const doubted: Partial<PrintedLine> = {
    quantity: '-2',
    unit: 'şt',
    unit_price: '6.25',
    amount: '12.00',
    unsure: ['quantity', 'amount', 'unit_price'],
  }
  const all = [
    'The item is new.',
    '“şt” is none of your units.',
    'Quantity times unit price is 12.50, but 12.00 is printed.',
    'Printed with a minus: type !refund in More, or delete the row.',
    'The reader was not sure of the quantity.',
    'The reader was not sure of the amount.',
    'The reader was not sure of the unit price.',
  ]
  const left = (...edit: [string, Parameters<typeof reasonsLeft>[2], boolean?]) => {
    const kept = reasonsLeft(rowOf(doubted).reasons, edit[0], edit[1], edit[2] ?? false)
    return all.flatMap((text, index) => (kept.some((one) => one.text === text) ? index : []))
  }

  it('the item, but not the unit that the item fills in', () => {
    expect(left('item', { itemId: 'milk', unitId: 'kg' }, true)).toEqual([1, 2, 3, 4, 5, 6])
  })

  it.each([
    { printed_text: '4600 1234' },
    { suggestion: { item: 'Milk', product: null, category: null } },
  ])('the item of %o', (printed) => {
    expect(reasonsLeft(rowOf(printed).reasons, 'item', { itemId: 'milk' }, false)).toEqual([])
  })

  it('an item that was only a near match', () => {
    const { reasons } = matched({ printed_text: 'SUD 1L' }, earlier())
    expect(reasonsLeft(reasons, 'item', { itemId: 'milk' }, false)).toEqual([])
  })

  it('the numbers', () => {
    expect(left('qty', { quantity: 1000 })).toEqual([0, 1, 5])
    expect(left('amount', { amount: 1000 })).toEqual([0, 1, 4])
  })

  it('the unit, also when it is typed beside the quantity', () => {
    expect(left('unit', { unitId: 'kg' })).toEqual([0, 2, 3, 4, 5, 6])
    expect(left('qty', { quantity: 1000, unitId: 'kg' })).toEqual([0, 5])
  })

  it('the size, also when it is typed beside the quantity or goes with its unit', () => {
    const { reasons } = rowOf({ unsure: ['size'] })
    const size = { sizeQuantity: 40_000, sizeUnitId: 'kg' }
    const none = { sizeQuantity: null, sizeUnitId: null }
    expect(reasons.map(({ text }) => text)).toContain('The reader was not sure of the size.')
    const sizeLeft = (...edit: [string, Parameters<typeof reasonsLeft>[2]]) =>
      reasonsLeft(reasons, edit[0], edit[1], false).some(({ about }) => about.includes('size'))

    expect(sizeLeft('size', size)).toBe(false)
    expect(sizeLeft('qty', { quantity: 2000, unitId: 'kg', ...size })).toBe(false)
    expect(sizeLeft('unit', { unitId: 'kg', ...none })).toBe(false)
    expect(sizeLeft('qty', { quantity: 2000 })).toBe(true)
  })

  it('the minus with !refund, and with nothing else in More', () => {
    expect(left('more', { refund: true })).toEqual([0, 1, 2, 4, 5, 6])
    expect(left('more', { refund: false })).toHaveLength(7)
  })

  it('nothing for the note', () => {
    expect(left('note', { note: 'x' })).toHaveLength(7)
  })
})

describe('the next row to check', () => {
  const rows = ['a', 'b', 'c', 'd'].map((id) => ({
    ...rowOf({}),
    id,
    reasons: ['b', 'd'].includes(id) ? rowOf({}).reasons : [],
  }))

  it.each([
    [undefined, 'b'],
    ['a', 'b'],
    ['b', 'd'],
    ['d', 'b'],
  ])('after %s is %s', (from, to) => {
    expect(nextToCheck(rows, from)?.id).toBe(to)
  })

  it('is the same row when it is the only one, and none when none is marked', () => {
    expect(nextToCheck(rows.slice(0, 2), 'b')?.id).toBe('b')
    expect(nextToCheck(rows.slice(0, 1), 'a')).toBeUndefined()
  })
})
