import { describe, expect, it } from 'vitest'
import { readQuickLine } from './quick-line'
import type { ReceiptValues } from './read-pieces'
import { newName } from './typed-name'

const categories: { id: string; name: string; kind: 'expense' | 'income' | null }[] = [
  { id: 'taxi', name: 'Taxi', kind: 'expense' },
  { id: 'fruits', name: 'Fruits', kind: 'expense' },
  { id: 'fruits-veggies', name: 'Fruits & veggies', kind: 'expense' },
  { id: 'cafe', name: 'Кафе', kind: 'expense' },
  { id: 'salary', name: 'Salary', kind: 'income' },
]
const items = [
  { id: 'potato', name: 'Potato' },
  { id: 'labneh', name: 'Labneh cheese' },
  { id: 'kiwi', name: 'Kiwi' },
  { id: 'bread', name: 'Хлеб' },
  { id: 'powder', name: 'Washing powder' },
  { id: 'tea', name: 'Tea' },
]
const products = [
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
    name: 'ariel 4kg',
    itemId: 'powder',
    unitId: null,
    sizeQuantity: null,
    sizeUnitId: null,
  },
  {
    id: 'kiwi-gold',
    name: 'Kiwi gold',
    itemId: 'kiwi',
    unitId: 'kg',
    sizeQuantity: null,
    sizeUnitId: null,
  },
  {
    id: 'tea-product',
    name: 'tea',
    itemId: 'powder',
    unitId: null,
    sizeQuantity: null,
    sizeUnitId: null,
  },
]
const lastCategories = {
  potato: 'fruits',
  labneh: 'archived-category',
  bread: 'cafe',
  powder: 'cafe',
}
const lastProductCategories = { persil: 'fruits', 'kiwi-gold': 'archived-category' }
const people = [
  { id: 'wife', name: 'Wife' },
  { id: 'son', name: 'Son' },
  { id: 'my-wife', name: 'My wife' },
]
const tags = [
  { id: 'home-ag', name: 'home-ag' },
  { id: 'gift', name: 'gift' },
  { id: 'my-tag', name: 'My tag' },
]
const events = [
  { id: 'ramadan', name: 'Ramadan 2026' },
  { id: 'renovation', name: 'Renovation' },
]
const shops = [
  { id: 'ak-gaya', name: 'Ak gaya' },
  { id: 'bereket', name: 'Bereket bazaar' },
]
const units = [
  ...['kg', 'g', 'l', 'ml', 'm', 'm2'].map((name) => ({ id: name, name })),
  { id: 'unit-pack', name: 'pack' },
  { id: 'unit-bottle', name: 'Bottle' },
  { id: 'unit-item', name: 'item' },
]
const lastUnits = { potato: 'kg', labneh: 'gone-unit', powder: 'unit-bottle' }
const wallets = [
  { id: 'cash', name: 'Cash', currency: 'TMT' as const },
  { id: 'dollars', name: 'Dollars', currency: 'USD' as const },
  { id: 'home safe', name: 'Home safe', currency: 'TMT' as const },
]

const read = (
  text: string,
  walletId = 'cash',
  today = '2026-12-18',
  knownCategories = categories,
) =>
  readQuickLine({
    text,
    categories: knownCategories,
    wallets,
    items,
    products,
    people,
    tags,
    events,
    shops,
    units,
    lastCategories,
    lastProductCategories,
    lastUnits,
    date: '2026-12-10',
    walletId,
    mainCurrency: 'TMT',
    today,
  })

const readWithBuiltIn = (text: string, ofUser: typeof categories = []) =>
  read(text, 'cash', '2026-12-18', [
    ...ofUser,
    { id: 'transfer', name: 'Transfer', kind: null },
    { id: 'commission', name: 'Commission', kind: 'expense' },
    { id: 'debt', name: 'Debt', kind: null },
    { id: 'correction', name: 'Correction', kind: null },
  ])

const unreadable = (text: string) =>
  read(text).pieces.filter((piece) => piece.kind === 'unreadable')

/** The text of each unreadable piece. */
const refusedWords = (text: string) =>
  unreadable(text).map(({ start, end }) => text.slice(start, end))

const readOnReceipt = (text: string, ofUser: typeof categories = []) =>
  readQuickLine({
    text,
    categories: [...ofUser, { id: 'debt', name: 'Debt', kind: null }],
    wallets,
    items,
    products,
    people,
    tags,
    events,
    shops,
    units,
    lastCategories,
    lastProductCategories,
    lastUnits,
    date: '2026-12-10',
    walletId: 'cash',
    receipt: { shopId: null, eventId: null, personIds: [], tagIds: [] },
    mainCurrency: 'TMT',
    today: '2026-12-18',
  })
describe('reading an amount', () => {
  it('reads a bare number into minor units of the wallet currency', () => {
    expect(read('20').draft).toEqual({
      kind: 'transaction',
      date: '2026-12-10',
      walletId: 'cash',
      amount: 2000,
      categoryId: null,
      itemId: null,
      productId: null,
      personIds: [],
      tagIds: [],
      eventId: null,
      shopId: null,
      note: '',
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

  it.each([
    ['11.64', 1164],
    ['11,64', 1164],
    ['7.5', 750],
  ])('reads %s with either decimal mark', (text, minor) => {
    expect(read(text).draft?.amount).toBe(minor)
  })

  it('adds the parts of a sum and stores only the total', () => {
    const reading = read('20+15+20.50')
    expect(reading.draft?.amount).toBe(5550)
    expect(reading.pieces).toEqual([{ kind: 'amount', start: 0, end: 11, minor: 5550 }])
  })

  it('adds a sum without floating point drift', () => {
    expect(read('0.1+0.2').draft?.amount).toBe(30)
  })

  it.each([
    ['potato 1,840.50', 184_050],
    ['1,840', 184_000],
    ['potato 1,234,567.89', 123_456_789],
    ['/taxi 1,000+250', 125_000],
    ['1,84', 184],
  ])('reads %s, where a comma before three digits groups thousands', (text, minor) => {
    expect(read(text).draft?.amount).toBe(minor)
  })

  it('takes grouped numbers as a price per unit and as a price before discount', () => {
    expect(read('potato x2 *1,000').draft?.amount).toBe(200_000)
    expect(read('potato 1,000 was:1,840.50').draft).toMatchObject({
      amount: 100_000,
      priceBeforeDiscount: 184_050,
    })
  })

  it('cannot read more decimals than the currency has, and says so', () => {
    const reading = read('1.234')
    expect(reading.draft).toBeUndefined()
    expect(reading.pieces).toEqual([
      { kind: 'unreadable', start: 0, end: 5, reason: 'Use at most 2 decimals.' },
    ])
    expect(reading.cannotSave).toBe('Use at most 2 decimals.')
  })

  it('reads a second amount as unreadable', () => {
    const reading = read('20 15')
    expect(reading.draft).toBeUndefined()
    expect(unreadable('20 15')).toEqual([
      { kind: 'unreadable', start: 3, end: 5, reason: 'A line has one amount.' },
    ])
  })

  it('needs an amount to save anything', () => {
    for (const text of ['', ' ', '/taxi']) {
      const reading = read(text)
      expect(reading.draft).toBeUndefined()
      expect(reading.cannotSave).toBe('Add an amount')
    }
  })

  it.each([
    ['0', '0'],
    ['/taxi 0.00', '0.00'],
    ['/taxi 0+0', '0+0'],
    ['potato x2 *0', '*0'],
    ['$cash > $dollars 0 = 5', '0'],
  ])('refuses a zero amount: %s', (text, word) => {
    const reason = 'Type an amount above zero.'
    const start = text.indexOf(word)
    expect(unreadable(text)).toEqual([
      { kind: 'unreadable', start, end: start + word.length, reason },
    ])
    expect(read(text).cannotSave).toBe(reason)
    expect(read(text).draft).toBeUndefined()
    expect(read(text).transferDraft).toBeUndefined()
  })

  it('cannot save without a wallet', () => {
    expect(read('20', 'nowhere').cannotSave).toBe('Choose a wallet')
  })
})

describe('reading a category', () => {
  it('reads / and a known name, whatever its letter case', () => {
    const reading = read('/taxi 20')
    expect(reading.pieces).toEqual([
      { kind: 'category', start: 0, end: 5, id: 'taxi' },
      { kind: 'amount', start: 6, end: 8, minor: 2000 },
    ])
    expect(reading.draft?.categoryId).toBe('taxi')
    expect(read('/TAXI 20').draft?.categoryId).toBe('taxi')
    expect(read('/кафе 20').draft?.categoryId).toBe('cafe')
  })

  it('reads the pieces in any order', () => {
    expect(read('20 /taxi').draft).toMatchObject({ amount: 2000, categoryId: 'taxi' })
    expect(read('/taxi 20+15+20').draft).toMatchObject({ amount: 5500, categoryId: 'taxi' })
  })

  it('reads the name as one word, with _ for a space, whatever its letter case', () => {
    expect(read('/fruits_&_veggies 14').draft?.categoryId).toBe('fruits-veggies')
    expect(read('/FRUITS_&_Veggies 14').draft?.categoryId).toBe('fruits-veggies')
    expect(read('/fruits 14').draft?.categoryId).toBe('fruits')
  })

  it('reads the words after the name as the item', () => {
    const reading = read('/fruits_&_veggies kiwi 14')
    expect(reading.pieces.slice(0, 2)).toEqual([
      { kind: 'category', start: 0, end: 17, id: 'fruits-veggies' },
      { kind: 'item', start: 18, end: 22, id: 'kiwi' },
    ])
    expect(reading.draft).toMatchObject({ categoryId: 'fruits-veggies', itemId: 'kiwi' })
  })

  it('takes words after the name that are no item as a new item', () => {
    const { draft } = read('/fruits_&_veggies mango 14')
    expect(draft).toMatchObject({ categoryId: 'fruits-veggies', itemId: 'new:item:mango' })
  })

  it('reads spaces in the name as the end of the name', () => {
    const reading = read('/fruits & veggies kiwi 14')
    expect(reading.pieces.slice(0, 3)).toMatchObject([
      { kind: 'category', start: 0, end: 7, id: 'fruits' },
      { kind: 'unreadable', start: 8, end: 9 },
      { kind: 'item', start: 10, end: 22, id: 'new:item:veggies kiwi' },
    ])
  })

  it('says that categories are added on the Categories page when the name is unknown', () => {
    const reading = read('/groceries 14')
    expect(reading.pieces[0]).toEqual({
      kind: 'unreadable',
      start: 0,
      end: 10,
      reason: 'No category “groceries”. Categories are added on the Categories page.',
    })
    expect(reading.draft).toBeUndefined()
  })

  it('reads /commission as any category', () => {
    const { draft } = readWithBuiltIn('/commission 5')
    expect(draft).toMatchObject({ categoryId: 'commission', amount: 500, toFinish: false })
  })

  it('takes the built-in Commission before one the user made earlier', () => {
    const { draft } = readWithBuiltIn('/commission 5', [
      { id: 'mine', name: 'Commission', kind: 'expense' },
    ])
    expect(draft).toMatchObject({ categoryId: 'commission' })
  })

  it.each(['/transfer 5', '/TRANSFER 5'])('refuses %j and says how a transfer is typed', (text) => {
    const reading = readWithBuiltIn(text, [{ id: 'mine', name: 'Transfer', kind: 'expense' }])
    expect(reading.pieces[0]).toEqual({
      kind: 'unreadable',
      start: 0,
      end: 9,
      reason: 'For a transfer, type $from > $to amount in the quick line.',
    })
    expect(reading.draft).toBeUndefined()
  })

  it.each([
    ['/correction 5', []],
    ['/CORRECTION 5', [{ id: 'mine', name: 'Correction', kind: 'expense' as const }]],
  ])('refuses %j, also when the user has a category of that name', (text, ofUser) => {
    const reading = readWithBuiltIn(text, ofUser)
    expect(reading.pieces[0]).toMatchObject({
      kind: 'unreadable',
      start: 0,
      reason: 'For a correction, count the wallet on the Wallets page.',
    })
    expect(reading.draft).toBeUndefined()
  })

  it('takes the built-in Debt before one the user made earlier', () => {
    const { draft } = readWithBuiltIn('/debt @wife -5', [
      { id: 'mine', name: 'Debt', kind: 'expense' },
    ])
    expect(draft).toMatchObject({ categoryId: 'debt' })
  })

  it('refuses an empty name after /', () => {
    expect(unreadable('/ 20')[0]?.reason).toBe('Type a category name after /.')
  })
})

describe('reading an item', () => {
  it('reads bare text as a known item, whatever its letter case', () => {
    const reading = read('POTATO 11.64')
    expect(reading.pieces[0]).toEqual({ kind: 'item', start: 0, end: 6, id: 'potato' })
    expect(reading.draft).toMatchObject({ itemId: 'potato', amount: 1164 })
    expect(read('хлеб 3').draft?.itemId).toBe('bread')
  })

  it('lets a name run until the next marker or number', () => {
    const reading = read('labneh cheese 32 /taxi')
    expect(reading.pieces[0]).toEqual({ kind: 'item', start: 0, end: 13, id: 'labneh' })
    expect(reading.draft).toMatchObject({ itemId: 'labneh', amount: 3200, categoryId: 'taxi' })
  })

  it('reads an item after the amount and between other pieces', () => {
    expect(read('11.64 potato').draft).toMatchObject({ itemId: 'potato', amount: 1164 })
    expect(read('/taxi potato 5 $dollars').draft).toMatchObject({ itemId: 'potato' })
  })

  it('does not take only the first words of a longer name', () => {
    expect(read('labneh 32').draft?.itemId).toBe('new:item:labneh')
    expect(read('potato chips 5').draft?.itemId).toBe('new:item:potato chips')
  })

  it('reads a second item as unreadable', () => {
    expect(unreadable('potato 5 kiwi')[0]?.reason).toBe('A line has one item.')
  })

  it('reads a line with no item as no item', () => {
    expect(read('/taxi 20').fields).toMatchObject({ values: { itemId: null } })
  })
})

describe('reading a product', () => {
  it('gives the product and its item, whole and whatever its letter case', () => {
    const reading = read('PERSIL 3KG 185')
    expect(reading.pieces[0]).toEqual({ kind: 'product', start: 0, end: 10, id: 'persil' })
    expect(reading.fields).toMatchObject({ values: { productId: 'persil', itemId: 'powder' } })
    expect(reading.draft).toMatchObject({ productId: 'persil', itemId: 'powder', amount: 18_500 })
    expect(read('persil 185').draft?.itemId).toBe('new:item:persil')
  })

  it('gives no product for an item', () => {
    expect(read('washing powder 185').draft).toMatchObject({ productId: null, itemId: 'powder' })
  })

  it('takes the product before an item with the same name, as old data may hold', () => {
    expect(read('tea 5').draft).toMatchObject({ productId: 'tea-product', itemId: 'powder' })
  })

  it.each(['persil 3kg 185 potato', 'potato 185 persil 3kg', 'persil 3kg 185 ariel 4kg'])(
    'allows one item or product on a line: %s',
    (text) => {
      expect(read(text).cannotSave).toBe('A line has one item.')
    },
  )

  it('is read after a marker and after a quantity with no unit', () => {
    expect(read('/taxi persil 3kg 185').draft).toMatchObject({ productId: 'persil' })
    expect(read('@wife persil 3kg 185').draft).toMatchObject({ productId: 'persil' })
    expect(read('x2 persil 3kg 185').draft).toMatchObject({ productId: 'persil', quantity: 2000 })
  })

  it('is typed as the name of an item is', () => {
    expect(read('185 persil 3k').typing).toMatchObject({ list: 'item', text: 'persil 3k' })
  })
})

describe('what a product fills', () => {
  it('is the category last used with it', () => {
    const { fields, draft } = read('persil 3kg 185')
    expect(fields).toMatchObject({
      values: { categoryId: 'fruits' },
      sources: { categorySource: 'product' },
    })
    expect(draft).toMatchObject({ categoryId: 'fruits', toFinish: false })
  })

  it('is the category last used with its item when its own has none that is active', () => {
    expect(read('ariel 4kg 185').fields).toMatchObject({
      values: { categoryId: 'cafe' },
      sources: { categorySource: 'item' },
    })
    expect(read('kiwi gold 185').fields).toMatchObject({ values: { categoryId: null } })
  })

  it('is its usual unit and size for a quantity with no unit', () => {
    const usual = {
      quantity: 2000,
      unitId: 'unit-pack',
      sizeQuantity: 3000,
      sizeUnitId: 'kg',
    }
    const { fields, draft } = read('persil 3kg x2 185')
    expect(fields).toMatchObject({ values: usual, sources: { unitSource: 'product' } })
    expect(draft).toMatchObject(usual)
  })

  it('is no unit of its item when it has none of its own', () => {
    const { fields } = read('ariel 4kg x2 185')
    expect(fields).toMatchObject({ values: { quantity: 2000, unitId: null } })
    expect(fields?.sources.unitSource).toBeUndefined()
  })

  it('never wins over what is typed, and gives another unit no size', () => {
    expect(read('persil 3kg x2 bottle /taxi 185').fields).toMatchObject({
      values: { categoryId: 'taxi', unitId: 'unit-bottle', sizeQuantity: null, sizeUnitId: null },
      sources: { categorySource: 'typed', unitSource: 'typed' },
    })
  })

  it('is its usual size for its usual unit typed with no size', () => {
    const { fields, draft } = read('persil 3kg x1 pack 185')
    expect(fields).toMatchObject({ sources: { unitSource: 'typed', sizeSource: 'product' } })
    expect(draft).toMatchObject({ unitId: 'unit-pack', sizeQuantity: 3000, sizeUnitId: 'kg' })
  })

  it('keeps a typed size with its usual unit', () => {
    const { fields } = read('persil 3kg x1 pack (5 kg) 185')
    expect(fields).toMatchObject({ values: { sizeQuantity: 5000, sizeUnitId: 'kg' } })
    expect(fields?.sources.sizeSource).toBeUndefined()
  })

  it('is no unit and no size with no typed quantity, and never the amount', () => {
    expect(read('persil 3kg 185').draft).toMatchObject({
      quantity: null,
      unitId: null,
      sizeQuantity: null,
      sizeUnitId: null,
      periodStart: null,
      periodEnd: null,
    })
    const reading = read('persil 3kg x1')
    expect(reading.fields?.values.amount).toBeUndefined()
    expect(reading.cannotSave).toBe('Add an amount')
  })
})

describe('filling the category from the item', () => {
  it('takes the category last used with the item, and says so', () => {
    const reading = read('potato 11.64')
    expect(reading.draft).toMatchObject({ itemId: 'potato', categoryId: 'fruits', toFinish: false })
    expect(reading.fields).toMatchObject({
      values: { categoryId: 'fruits', toFinish: false },
      sources: { categorySource: 'item' },
    })
  })

  it('prefers the typed category', () => {
    const reading = read('potato 11.64 /taxi')
    expect(reading.draft?.categoryId).toBe('taxi')
    expect(reading.fields?.sources.categorySource).toBe('typed')
  })

  it('leaves the category empty for an item that was never used with one', () => {
    const reading = read('kiwi 5')
    expect(reading.draft).toMatchObject({ categoryId: null, toFinish: true })
    expect(reading.fields?.sources.categorySource).toBeUndefined()
  })

  it('does not take a category that is no longer active', () => {
    expect(read('labneh cheese 5').draft).toMatchObject({ itemId: 'labneh', categoryId: null })
  })

  it('reads the typed category after the item as the typed one', () => {
    expect(read('/кафе potato 5').draft?.categoryId).toBe('cafe')
  })
})

describe('the name being typed at the end', () => {
  it('is an item typed at the end of the text', () => {
    expect(read('potato 5 kiw').typing).toEqual({ list: 'item', start: 9, end: 12, text: 'kiw' })
    expect(read('pot').typing).toEqual({ list: 'item', start: 0, end: 3, text: 'pot' })
  })

  it('is a known item too, so that Enter can take it', () => {
    expect(read('potato').typing).toEqual({ list: 'item', start: 0, end: 6, text: 'potato' })
  })

  it('runs over several words of a name', () => {
    expect(read('5 labneh che').typing).toEqual({
      list: 'item',
      start: 2,
      end: 12,
      text: 'labneh che',
    })
  })

  it('starts after the / or $ of a category or wallet', () => {
    expect(read('5 /ta').typing).toEqual({ list: 'category', start: 3, end: 5, text: 'ta' })
    expect(read('5 $dol').typing).toEqual({ list: 'wallet', start: 3, end: 6, text: 'dol' })
  })

  it('is empty right after the / or $', () => {
    expect(read('5 /').typing).toEqual({ list: 'category', start: 3, end: 3, text: '' })
  })

  it('is the name with spaces, though it is typed with _', () => {
    expect(read('5 /fruits_&_ve').typing).toEqual({
      list: 'category',
      start: 3,
      end: 14,
      text: 'fruits & ve',
    })
    expect(read('5 $home_sa').typing).toEqual({
      list: 'wallet',
      start: 3,
      end: 10,
      text: 'home sa',
    })
  })

  it('is the item after a known category name', () => {
    expect(read('/fruits_&_veggies ki').typing).toEqual({
      list: 'item',
      start: 18,
      end: 20,
      text: 'ki',
    })
  })

  it('is none once a space, amount, note or date follows', () => {
    expect(read('potato ').typing).toBeUndefined()
    expect(read('potato 5').typing).toBeUndefined()
    expect(read('5 ; pot').typing).toBeUndefined()
    expect(read('5 date:12-01').typing).toBeUndefined()
    expect(read('5 ?').typing).toBeUndefined()
    expect(read('').typing).toBeUndefined()
  })
})

describe('reading a wallet', () => {
  it('reads $ and a known name for this line only, whatever its letter case', () => {
    const reading = read('$DOLLARS 20')
    expect(reading.pieces[0]).toEqual({ kind: 'wallet', start: 0, end: 8, id: 'dollars' })
    expect(reading.draft).toMatchObject({ walletId: 'dollars', amount: 2000 })
  })

  it('reads the name as one word, with _ for a space', () => {
    expect(read('$home_safe 20').draft?.walletId).toBe('home safe')
    expect(read('$HOME_safe potato 20').draft).toMatchObject({
      walletId: 'home safe',
      itemId: 'potato',
    })
  })

  it('reads spaces in the name as the end of the name', () => {
    expect(read('$home safe 20').draft).toMatchObject({
      walletId: 'home safe',
      itemId: 'new:item:safe',
    })
  })

  it('takes the decimals of the typed wallet, wherever in the line it stands', () => {
    expect(read('1.234 $cash').cannotSave).toBe('Use at most 2 decimals.')
    expect(read('20 $dollars').draft?.amount).toBe(2000)
  })

  it('says which wallet is unknown', () => {
    expect(unreadable('$bank 20')[0]).toEqual({
      kind: 'unreadable',
      start: 0,
      end: 5,
      reason: 'No wallet “bank”.',
    })
    expect(unreadable('$ 20')[0]?.reason).toBe('Type a wallet name after $.')
  })

  it('reads a second wallet as unreadable', () => {
    expect(unreadable('$cash $dollars 20')[0]?.reason).toBe('A line has one wallet.')
  })
})

describe('where the values come from', () => {
  it('takes the date and wallet at the top unless the line says otherwise', () => {
    expect(read('20').fields).toMatchObject({
      values: { walletId: 'cash', date: '2026-12-10' },
      sources: { walletSource: 'top', dateSource: 'top' },
    })
    expect(read('20 $dollars date:12-01').fields).toMatchObject({
      values: { walletId: 'dollars', date: '2026-12-01' },
      sources: { walletSource: 'typed', dateSource: 'typed' },
    })
  })

  it('shows the fields of a line that cannot be saved yet', () => {
    expect(read('/taxi').fields).toMatchObject({
      values: { categoryId: 'taxi', amount: undefined },
    })
  })
})

describe('reading to finish', () => {
  it('reads a lone ? as the mark', () => {
    const reading = read('/taxi 20 ?')
    expect(reading.pieces[2]).toEqual({ kind: 'finish', start: 9, end: 10 })
    expect(reading.draft).toMatchObject({ categoryId: 'taxi', toFinish: true })
    expect(reading.fields).toMatchObject({
      values: { toFinish: true },
      sources: { toFinishSource: 'typed' },
    })
  })

  it('does not mark a line that has a category', () => {
    expect(read('/taxi 20').draft?.toFinish).toBe(false)
  })

  it('marks a line with no category, and says why', () => {
    expect(read('20').fields).toMatchObject({
      values: { toFinish: true },
      sources: { toFinishSource: 'no category' },
    })
  })

  it('reads a second ? as unreadable', () => {
    expect(unreadable('20 ? ?')[0]?.reason).toBe('A line has one ? mark.')
  })
})

describe('reading a note', () => {
  it('runs from ; to the end, whatever it holds', () => {
    const reading = read('/taxi 20 ; paid at the door $x 5 ?')
    expect(reading.pieces.at(-1)).toEqual({
      kind: 'note',
      start: 9,
      end: 34,
      text: 'paid at the door $x 5 ?',
    })
    expect(reading.draft).toMatchObject({ note: 'paid at the door $x 5 ?', toFinish: false })
  })

  it('needs no space after the ;', () => {
    expect(read('20 ;cash for the door').draft?.note).toBe('cash for the door')
  })

  it('starts at a ; in the middle of a word', () => {
    expect(read('20;fresh today').draft).toMatchObject({ amount: 2000, note: 'fresh today' })
  })

  it('keeps unknown text out of the note', () => {
    expect(read('20 mango').draft).toMatchObject({ itemId: 'new:item:mango', note: '' })
  })
})

describe('reading a date', () => {
  it('reads MM-DD as the latest such day not after today', () => {
    expect(read('20 date:12-01').draft?.date).toBe('2026-12-01')
    expect(read('20 date:12-18').draft?.date).toBe('2026-12-18')
    expect(read('20 date:12-19').draft?.date).toBe('2025-12-19')
  })

  it('reaches last December early in January', () => {
    expect(read('20 date:12-18', 'cash', '2027-01-03').draft?.date).toBe('2026-12-18')
    expect(read('20 date:01-02', 'cash', '2027-01-03').draft?.date).toBe('2027-01-02')
  })

  it('finds the latest 29 February', () => {
    expect(read('20 date:02-29', 'cash', '2026-12-18').draft?.date).toBe('2024-02-29')
  })

  it('reads YYYY-MM-DD as it is', () => {
    expect(read('20 date:2026-11-30').draft?.date).toBe('2026-11-30')
  })

  it.each(['date:', 'date:13-01', 'date:02-30', 'date:2026-02-30', 'date:tomorrow', 'date:12-1'])(
    'cannot read %s',
    (word) => {
      const reading = read(`20 ${word}`)
      expect(reading.draft).toBeUndefined()
      expect(reading.pieces[1]).toEqual({
        kind: 'unreadable',
        start: 3,
        end: 3 + word.length,
        reason: 'Type a real day, such as date:12-18 or date:2026-12-18.',
      })
    },
  )

  it('reads a second date as unreadable', () => {
    expect(unreadable('20 date:12-01 date:12-02')[0]?.reason).toBe('A line has one date.')
  })
})

describe('reading people', () => {
  it('reads @ and a known name, whatever its letter case', () => {
    const reading = read('@wife potato 5')
    expect(reading.pieces).toEqual([
      { kind: 'person', start: 0, end: 5, id: 'wife' },
      { kind: 'item', start: 6, end: 12, id: 'potato' },
      { kind: 'amount', start: 13, end: 14, minor: 500 },
    ])
    expect(reading.draft).toMatchObject({ personIds: ['wife'], itemId: 'potato', amount: 500 })
    expect(read('@WIFE 5').draft?.personIds).toEqual(['wife'])
  })

  it('reads any number of people, in any place before the note', () => {
    expect(read('@wife @son 20').draft?.personIds).toEqual(['wife', 'son'])
    expect(read('20 @son potato @wife').draft?.personIds).toEqual(['son', 'wife'])
    expect(read('@wife 20 ; for @son').draft?.personIds).toEqual(['wife'])
  })

  it('reads _ as a space in the name', () => {
    expect(read('@my_wife 20').draft?.personIds).toEqual(['my-wife'])
    expect(read('@my wife 20').draft).toMatchObject({
      personIds: ['new:person:my'],
      itemId: 'new:item:wife',
    })
  })

  it('says People in the fields, with the ids', () => {
    expect(read('@wife @son 20').fields?.values.personIds).toEqual(['wife', 'son'])
    expect(read('20').fields?.values.personIds).toEqual([])
  })

  it('cannot read a bare @', () => {
    expect(unreadable('@ 20')[0]?.reason).toBe('Type a person name after @.')
  })

  it('keeps a person typed twice once, warns, and still saves', () => {
    const reading = read('@wife @Wife 20')
    expect(reading.draft?.personIds).toEqual(['wife'])
    expect(reading.warnings).toEqual(['@Wife twice, kept once'])
    expect(reading.cannotSave).toBeUndefined()
  })

  it('has no warning when nothing is repeated', () => {
    expect(read('@wife @son 20').warnings).toEqual([])
  })

  it('names the person being typed at the end, for the suggestions', () => {
    expect(read('5 @wi').typing).toEqual({ list: 'person', start: 3, end: 5, text: 'wi' })
    expect(read('5 @my_w').typing).toEqual({ list: 'person', start: 3, end: 7, text: 'my w' })
    expect(read('5 @').typing).toEqual({ list: 'person', start: 3, end: 3, text: '' })
  })

  it('has no person being typed once a space follows', () => {
    expect(read('@wife ').typing).toBeUndefined()
  })

  it('names the item typed after a person, as a name run', () => {
    expect(read('@wife kiw').typing).toEqual({ list: 'item', start: 6, end: 9, text: 'kiw' })
  })
})

describe('reading tags', () => {
  it('reads # and a known name, whatever its letter case', () => {
    const reading = read('#home-ag potato 5')
    expect(reading.pieces).toEqual([
      { kind: 'tag', start: 0, end: 8, id: 'home-ag' },
      { kind: 'item', start: 9, end: 15, id: 'potato' },
      { kind: 'amount', start: 16, end: 17, minor: 500 },
    ])
    expect(reading.draft).toMatchObject({ tagIds: ['home-ag'], itemId: 'potato', amount: 500 })
    expect(read('#HOME-AG 5').draft?.tagIds).toEqual(['home-ag'])
  })

  it('reads any number of tags, in any place before the note', () => {
    expect(read('#home-ag #gift 20').draft?.tagIds).toEqual(['home-ag', 'gift'])
    expect(read('20 #gift potato #home-ag').draft?.tagIds).toEqual(['gift', 'home-ag'])
    expect(read('#gift 20 ; for #home-ag').draft?.tagIds).toEqual(['gift'])
  })

  it('reads _ as a space in the name', () => {
    expect(read('#my_tag 20').draft?.tagIds).toEqual(['my-tag'])
    expect(read('#my tag 20').draft).toMatchObject({
      tagIds: ['new:tag:my'],
      itemId: 'new:item:tag',
    })
  })

  it('reads people and tags of one line apart', () => {
    const draft = read('@wife @son #home-ag #gift potato 20').draft
    expect(draft).toMatchObject({ personIds: ['wife', 'son'], tagIds: ['home-ag', 'gift'] })
  })

  it('says Tags in the fields, with the ids', () => {
    expect(read('#home-ag #gift 20').fields?.values.tagIds).toEqual(['home-ag', 'gift'])
    expect(read('20').fields?.values.tagIds).toEqual([])
  })

  it('cannot read a bare #', () => {
    expect(unreadable('# 20')[0]?.reason).toBe('Type a tag name after #.')
  })

  it('warns once for a person typed three times, so that the warnings can be keys', () => {
    expect(read('@wife @wife @wife 20').warnings).toEqual(['@wife twice, kept once'])
  })

  it('keeps a tag typed twice once, warns, and still saves', () => {
    const reading = read('#gift #Gift 20')
    expect(reading.draft?.tagIds).toEqual(['gift'])
    expect(reading.warnings).toEqual(['#Gift twice, kept once'])
    expect(reading.cannotSave).toBeUndefined()
  })

  it('warns of a person and of a tag typed twice, in the order typed', () => {
    expect(read('@wife #gift @wife #gift 20').warnings).toEqual([
      '@wife twice, kept once',
      '#gift twice, kept once',
    ])
  })

  it('has no warning when nothing is repeated', () => {
    expect(read('#home-ag #gift 20').warnings).toEqual([])
  })

  it('names the tag being typed at the end, for the suggestions', () => {
    expect(read('5 #ho').typing).toEqual({ list: 'tag', start: 3, end: 5, text: 'ho' })
    expect(read('5 #my_t').typing).toEqual({ list: 'tag', start: 3, end: 7, text: 'my t' })
    expect(read('5 #').typing).toEqual({ list: 'tag', start: 3, end: 3, text: '' })
  })

  it('has no tag being typed once a space follows', () => {
    expect(read('#gift ').typing).toBeUndefined()
  })

  it('names the item typed after a tag, as a name run', () => {
    expect(read('#gift kiw').typing).toEqual({ list: 'item', start: 6, end: 9, text: 'kiw' })
  })
})

describe('reading an event', () => {
  it('reads ^ and a known name, with _ for a space and whatever its letter case', () => {
    const reading = read('^Ramadan_2026 potato 40')
    expect(reading.pieces).toEqual([
      { kind: 'event', start: 0, end: 13, id: 'ramadan' },
      { kind: 'item', start: 14, end: 20, id: 'potato' },
      { kind: 'amount', start: 21, end: 23, minor: 4000 },
    ])
    expect(reading.draft).toMatchObject({ eventId: 'ramadan', itemId: 'potato', amount: 4000 })
    expect(read('40 ^RAMADAN_2026').draft?.eventId).toBe('ramadan')
    expect(read('^ramadan 40').draft?.eventId).toBe('new:event:ramadan')
  })

  it('says Event in the fields, with the id', () => {
    expect(read('^renovation 40').fields?.values.eventId).toBe('renovation')
    expect(read('40').fields?.values.eventId).toBeNull()
    expect(read('40').draft?.eventId).toBeNull()
  })

  it('cannot read a bare ^', () => {
    expect(unreadable('^ 40')[0]?.reason).toBe('Type an event name after ^.')
  })

  it('cannot read two different events', () => {
    const reading = read('^renovation ^ramadan_2026 40')
    expect(reading.draft).toBeUndefined()
    expect(reading.cannotSave).toBe('A line has one event.')
    expect(reading.fields?.values.eventId).toBe('renovation')
  })

  it('keeps the same event typed twice once, warns, and still saves', () => {
    const reading = read('^ramadan_2026 ^Ramadan_2026 40')
    expect(reading.draft?.eventId).toBe('ramadan')
    expect(reading.warnings).toEqual(['^Ramadan_2026 twice, kept once'])
    expect(reading.cannotSave).toBeUndefined()
  })

  it('names the event being typed at the end, for the suggestions', () => {
    expect(read('5 ^ram').typing).toEqual({ list: 'event', start: 3, end: 6, text: 'ram' })
    expect(read('5 ^ramadan_2').typing).toEqual({
      list: 'event',
      start: 3,
      end: 12,
      text: 'ramadan 2',
    })
    expect(read('5 ^').typing).toEqual({ list: 'event', start: 3, end: 3, text: '' })
    expect(read('^renovation ').typing).toBeUndefined()
  })
})

describe('reading a shop', () => {
  it('reads shop: and a known name, with _ for a space and whatever its letter case', () => {
    const reading = read('shop:Ak_gaya potato 40')
    expect(reading.pieces).toEqual([
      { kind: 'shop', start: 0, end: 12, id: 'ak-gaya' },
      { kind: 'item', start: 13, end: 19, id: 'potato' },
      { kind: 'amount', start: 20, end: 22, minor: 4000 },
    ])
    expect(reading.draft).toMatchObject({ shopId: 'ak-gaya', itemId: 'potato', amount: 4000 })
    expect(read('40 shop:BEREKET_BAZAAR').draft?.shopId).toBe('bereket')
    expect(read('shop:ak gaya 40').draft?.shopId).toBe('new:shop:ak')
  })

  it('says Shop in the fields, with the id', () => {
    expect(read('shop:bereket_bazaar 40').fields?.values.shopId).toBe('bereket')
    expect(read('40').fields?.values.shopId).toBeNull()
    expect(read('40').draft?.shopId).toBeNull()
  })

  it('cannot read a bare shop:', () => {
    expect(unreadable('shop: 40')[0]?.reason).toBe('Type a shop name after shop:.')
  })

  it('cannot read two different shops', () => {
    const reading = read('shop:ak_gaya shop:bereket_bazaar 40')
    expect(reading.draft).toBeUndefined()
    expect(reading.cannotSave).toBe('A line has one shop.')
    expect(reading.fields?.values.shopId).toBe('ak-gaya')
  })

  it('keeps the same shop typed twice once, warns, and still saves', () => {
    const reading = read('shop:ak_gaya shop:Ak_gaya 40')
    expect(reading.draft?.shopId).toBe('ak-gaya')
    expect(reading.warnings).toEqual(['shop:Ak_gaya twice, kept once'])
    expect(reading.cannotSave).toBeUndefined()
  })

  it('names the shop being typed at the end, for the suggestions', () => {
    expect(read('5 shop:ak_g').typing).toEqual({ list: 'shop', start: 7, end: 11, text: 'ak g' })
    expect(read('5 shop:').typing).toEqual({ list: 'shop', start: 7, end: 7, text: '' })
    expect(read('shop:ak_gaya ').typing).toBeUndefined()
  })

  it('reads an event, a shop and a person on one line', () => {
    expect(read('^ramadan_2026 shop:ak_gaya @wife potato 40').draft).toMatchObject({
      eventId: 'ramadan',
      shopId: 'ak-gaya',
      personIds: ['wife'],
      itemId: 'potato',
    })
  })
})

describe('reading a discount', () => {
  it('reads was: as the price before discount and the amount as paid', () => {
    const reading = read('potato 185 was:210')

    expect(reading.draft).toMatchObject({
      itemId: 'potato',
      amount: 18_500,
      priceBeforeDiscount: 21_000,
    })
    expect(reading.fields).toMatchObject({
      values: { amount: 18_500, priceBeforeDiscount: 21_000 },
    })
  })

  it('reads a percent as taken off the typed amount', () => {
    const reading = read('potato 300 -10%')

    expect(reading.draft).toMatchObject({ amount: 27_000, priceBeforeDiscount: 30_000 })
    expect(reading.fields).toMatchObject({ sources: { percentOff: '10' } })
  })

  it.each([
    ['300 -12.5%', 26_250, 30_000],
    ['300 -12,5%', 26_250, 30_000],
    ['100+200 -10%', 27_000, 30_000],
    // Half a unit goes away from zero: 502.5 and 4.5 are paid as 503 and 5.
    ['10.05 -50%', 503, 1005],
    ['0.09 -50%', 5, 9],
    ['1.01 -33.3%', 67, 101],
    ['-10% 300', 27_000, 30_000],
  ])('reads %s to the last minor unit', (text, amount, priceBeforeDiscount) => {
    expect(read(text).draft).toMatchObject({ amount, priceBeforeDiscount })
  })

  it('ends a name, and an item may follow', () => {
    expect(read('potato -12.5% 300').draft).toMatchObject({ itemId: 'potato', amount: 26_250 })
    expect(read('185 was:210 labneh cheese').draft).toMatchObject({
      itemId: 'labneh',
      priceBeforeDiscount: 21_000,
    })
    expect(read('300 -10% potato').draft).toMatchObject({ itemId: 'potato', amount: 27_000 })
  })

  it.each([
    ['185 was:185', 'was:185', 'The price before discount must be more than the amount.'],
    ['185 was:25', 'was:25', 'The price before discount must be more than the amount.'],
    ['was:25 185', 'was:25', 'The price before discount must be more than the amount.'],
    ['185 was:', 'was:', 'Type the price before discount after was:.'],
    ['185 was:cheap', 'was:cheap', 'Type a number, such as 1840.50.'],
    ['185 was:200+10', 'was:200+10', 'Type a number, such as 1840.50.'],
    ['185 was:210.123', 'was:210.123', 'Use at most 2 decimals.'],
    ['300 -0%', '-0%', 'Type a percent above 0 and below 100.'],
    ['300 -0.0%', '-0.0%', 'Type a percent above 0 and below 100.'],
    ['300 -100%', '-100%', 'Type a percent above 0 and below 100.'],
    ['300 -100.5%', '-100.5%', 'Type a percent above 0 and below 100.'],
    ['potato -10%', '-10%', 'A percent needs an amount on the line.'],
    ['185 was:210 -10%', '-10%', 'A line has one discount.'],
    ['300 -10% was:310', 'was:310', 'A line has one discount.'],
    ['0.01 -10%', '-10%', 'The amount is too small for this percent.'],
    ['0.01 -99%', '-99%', 'The amount is too small for this percent.'],
  ])('says why %s cannot be read', (text, piece, reason) => {
    const found = unreadable(text)

    expect(found.map(({ start, end }) => text.slice(start, end))).toEqual([piece])
    expect(found[0]).toMatchObject({ reason })
    expect(read(text).draft).toBeUndefined()
  })

  it('keeps asking for the amount while only was: is typed', () => {
    expect(read('potato was:210').cannotSave).toBe('Add an amount')
  })
})

describe('reading a period', () => {
  it('reads one month and several', () => {
    expect(read('/taxi @wife 9000 period:2026-11').draft).toMatchObject({
      amount: 900_000,
      categoryId: 'taxi',
      periodStart: '2026-11',
      periodEnd: '2026-11',
    })
    expect(read('/taxi 600 period:2026-06..2026-11').draft).toMatchObject({
      periodStart: '2026-06',
      periodEnd: '2026-11',
    })
  })

  it('leaves the date alone, and an item name may follow it', () => {
    expect(read('period:2026-10 potato 5').draft).toMatchObject({
      date: '2026-12-10',
      itemId: 'potato',
      amount: 500,
      periodStart: '2026-10',
    })
  })

  const form = 'Type months, such as 2026-10 or 2026-06..2026-11.'
  it.each([
    ['period:', form],
    ['period:10', form],
    ['period:winter', form],
    ['period:2026-10-01', form],
    ['period:2026-06..2026-07..2026-08', form],
    ['period:..', form],
    ['period:2026-13', `There is no month 2026-13. ${form}`],
    ['period:2026-06..2026-00', `There is no month 2026-00. ${form}`],
    ['period:2026-06..', 'A period needs both its months, such as 2026-06..2026-11.'],
    ['period:..2026-11', 'A period needs both its months, such as 2026-06..2026-11.'],
    [
      'period:2026-11..2026-06',
      'The last month is before the first. Type the first one first, such as 2026-06..2026-11.',
    ],
  ])('cannot read %s', (piece, reason) => {
    const text = `20 ${piece} potato`
    expect(unreadable(text)).toEqual([
      { kind: 'unreadable', start: 3, end: 3 + piece.length, reason },
    ])
    expect(read(text).draft).toBeUndefined()
  })

  it('refuses a second one', () => {
    expect(unreadable('20 period:2026-10 period:2026-10')).toEqual([
      { kind: 'unreadable', start: 18, end: 32, reason: 'A line has one period.' },
    ])
  })
})

describe('reading an original amount', () => {
  it('stands beside the paid amount and changes nothing else', () => {
    const plain = read('/taxi @wife 900 ^ramadan_2026')
    const reading = read('/taxi @wife 900 orig:50usd ^ramadan_2026')

    expect(reading.draft).toEqual({
      ...plain.draft,
      amount: 90_000,
      originalAmount: 5000,
      originalCurrency: 'USD',
    })
    expect(reading.fields).toMatchObject({
      values: { amount: 90_000, originalAmount: 5000, originalCurrency: 'USD' },
    })
  })

  it.each([
    ['orig:50.5usd', 5050, 'USD'],
    ['orig:50,5USD', 5050, 'USD'],
    ['orig:0.01Eur', 1, 'EUR'],
  ] as const)('reads %s with the decimals of its currency', (piece, amount, currency) => {
    expect(read(`900 ${piece}`).draft).toMatchObject({
      originalAmount: amount,
      originalCurrency: currency,
    })
  })

  it('ends a name, and an item may follow', () => {
    expect(read('potato orig:50usd 900').draft).toMatchObject({ itemId: 'potato', amount: 90_000 })
    expect(read('900 orig:50usd labneh cheese').draft).toMatchObject({
      itemId: 'labneh',
      originalAmount: 5000,
    })
  })

  const help = 'Type a number and its currency, such as 50usd.'
  it.each([
    ['900 orig:', 'orig:', help],
    ['900 orig:50', 'orig:50', help],
    ['900 orig:usd', 'orig:usd', help],
    ['900 orig:50xyz', 'orig:50xyz', 'No currency “XYZ”.'],
    ['900 orig:50usdt', 'orig:50usdt', 'No currency “USDT”.'],
    [
      '900 orig:50tmt',
      'orig:50tmt',
      'The original amount cannot be in TMT, the currency of the wallet.',
    ],
    [
      'orig:50usd 900 $dollars',
      'orig:50usd',
      'The original amount cannot be in USD, the currency of the wallet.',
    ],
    ['900 orig:0usd', 'orig:0usd', 'Type an amount above zero.'],
    ['900 orig:-50usd', 'orig:-50usd', 'Type an amount above zero.'],
    ['900 orig:+50usd', 'orig:+50usd', 'Type a number, such as 1840.50.'],
    ['900 orig:20+30usd', 'orig:20+30usd', 'Type a number, such as 1840.50.'],
    ['900 orig:50.123usd', 'orig:50.123usd', 'Use at most 2 decimals.'],
    ['900 orig:50usd orig:40eur', 'orig:40eur', 'A line has one original amount.'],
  ])('says why %s cannot be read', (text, piece, reason) => {
    const found = unreadable(text)

    expect(found.map(({ start, end }) => text.slice(start, end))).toEqual([piece])
    expect(found[0]).toMatchObject({ reason })
    expect(read(text).draft).toBeUndefined()
  })

  it('is read on a receipt line too', () => {
    expect(onReceipt('potato 900 orig:50usd').draft).toMatchObject({
      shopId: 'ak-gaya',
      originalAmount: 5000,
      originalCurrency: 'USD',
    })
  })
})

describe('reading a rate', () => {
  it.each([
    ['$dollars potato 5 rate:19.5', 19.5],
    ['rate:19,5 potato 5 $dollars', 19.5],
    ['$dollars rate:20 potato 5', 20],
  ])('reads %s', (text, rate) => {
    const { draft, fields } = read(text)
    expect(draft).toMatchObject({ rate, walletId: 'dollars', itemId: 'potato', amount: 500 })
    expect(fields).toMatchObject({ values: { rate } })
  })

  it('has none when none is typed', () => {
    expect(read('$dollars 5').draft).toMatchObject({ rate: null })
  })

  it.each([
    ['5 rate:19.5', 'rate:19.5', 'TMT is the main currency, so its rate is always 1.'],
    ['$dollars 5 rate:0', 'rate:0', 'A rate must be above zero.'],
    ['$dollars 5 rate:-2', 'rate:-2', 'A rate must be above zero.'],
    ['$dollars 5 rate:abc', 'rate:abc', 'Type a number, such as 19.5.'],
    ['$dollars 5 rate:', 'rate:', 'Type a number, such as 19.5.'],
    ['$dollars 5 rate:19.5 rate:20', 'rate:20', 'A line has one rate.'],
  ])('refuses %s', (text, piece, reason) => {
    const reading = read(text)
    const found = unreadable(text)
    expect(found.map(({ start, end }) => text.slice(start, end))).toEqual([piece])
    expect(reading.cannotSave).toBe(reason)
    expect(reading.draft).toBeUndefined()
  })

  it('is read on a receipt line too', () => {
    expect(onReceipt('$dollars 5 rate:19.5').draft).toMatchObject({ rate: 19.5 })
  })
})

describe('a fee', () => {
  it.each(['fee:5', 'fee:'])(
    '%s on a line with no > is unreadable and names /commission',
    (piece) => {
      const reason = 'Only a transfer has a fee. For a fee paid elsewhere, type /commission.'
      expect(unreadable(`${piece} potato 20`)).toMatchObject([
        { start: 0, end: piece.length, reason },
      ])
      expect(read(`20 ${piece}`).cannotSave).toBe(reason)
    },
  )
})

describe('reading a word that is no piece', () => {
  it('says an unknown name: is not a field', () => {
    expect(unreadable('20 colour:red')[0]?.reason).toBe('“colour:” is not a field.')
  })

  it('does not take a word that only starts with x for a quantity', () => {
    expect(read('20 xylophone').draft?.itemId).toBe('new:item:xylophone')
  })

  it('reads a negative number as no amount at all', () => {
    expect(read('-20').draft).toBeUndefined()
  })
})

describe('reading !refund', () => {
  it('marks the line as money back in the category typed', () => {
    const reading = read('/taxi 12 !refund ; returned')

    expect(reading.pieces[2]).toEqual({ kind: 'refund', start: 9, end: 16 })
    expect(reading.fields).toMatchObject({ values: { refund: true, categoryId: 'taxi' } })
    expect(reading.draft).toMatchObject({ refund: true, amount: 1200, note: 'returned' })
  })

  it('takes the category filled in from the item or the product', () => {
    expect(read('potato 12 !refund').draft).toMatchObject({ refund: true, categoryId: 'fruits' })
    expect(read('persil 3kg 12 !refund').draft).toMatchObject({
      refund: true,
      categoryId: 'fruits',
    })
  })

  it('works in the built-in Commission, for a fee given back', () => {
    expect(readWithBuiltIn('/commission 5 !refund').draft).toMatchObject({
      refund: true,
      categoryId: 'commission',
    })
  })

  it('is one word, so an item may follow it', () => {
    expect(read('!refund potato 5').draft).toMatchObject({ refund: true, itemId: 'potato' })
  })

  it('keeps the quantity and the price before discount', () => {
    expect(read('potato x2 kg 12 was:15 !refund').draft).toMatchObject({
      refund: true,
      quantity: 2000,
      priceBeforeDiscount: 1500,
    })
  })

  it('is not on a line that does not say so', () => {
    expect(read('potato 12').draft?.refund).toBe(false)
  })

  it.each([
    ['an income category', '/salary 12 !refund'],
    ['no category', '12 !refund'],
    ['an item with no category yet', 'kiwi 12 !refund'],
  ])('is refused with %s', (_name, text) => {
    const reading = read(text)

    expect(reading.draft).toBeUndefined()
    expect(reading.cannotSave).toBe('A refund needs an expense category.')
    expect(unreadable(text)).toEqual([
      {
        kind: 'unreadable',
        start: text.indexOf('!'),
        end: text.length,
        reason: 'A refund needs an expense category.',
      },
    ])
    expect(reading.fields?.values.refund).toBe(false)
  })

  it.each(['!', '!ref', '!refunds', '!paid'])('does not read %s', (word) => {
    expect(unreadable(`/taxi 12 ${word}`)[0]?.reason).toBe('Only !refund goes after !.')
  })

  it('stands on a line once', () => {
    expect(read('/taxi 12 !refund !refund').cannotSave).toBe('A line has one !refund mark.')
  })
})

const header: ReceiptValues = {
  shopId: 'ak-gaya',
  eventId: 'ramadan',
  personIds: ['wife', 'my-wife'],
  tagIds: ['home-ag'],
}

const onReceipt = (text: string, receipt: Partial<ReceiptValues> = {}) =>
  readQuickLine({
    text,
    categories,
    wallets,
    items,
    products,
    people,
    tags,
    events,
    shops,
    units,
    lastUnits,
    lastCategories,
    lastProductCategories,
    date: '2026-12-10',
    walletId: 'cash',
    receipt: { ...header, ...receipt },
    mainCurrency: 'TMT',
    today: '2026-12-18',
  })

describe('a line of an open receipt', () => {
  it('takes the date, wallet and shop of the receipt and says so', () => {
    const reading = onReceipt('potato 40')
    expect(reading.draft).toMatchObject({
      date: '2026-12-10',
      walletId: 'cash',
      shopId: 'ak-gaya',
      itemId: 'potato',
    })
    expect(reading.fields).toMatchObject({
      sources: { dateSource: 'receipt', walletSource: 'receipt', shopSource: 'receipt' },
    })
  })

  it('names no source for the shop while the receipt has none', () => {
    const { fields } = onReceipt('potato 40', { shopId: null })
    expect(fields).toMatchObject({ values: { shopId: null } })
    expect(fields?.sources.shopSource).toBeUndefined()
  })

  it('can have its own period', () => {
    expect(onReceipt('potato 40 period:2026-10').draft).toMatchObject({
      date: '2026-12-10',
      periodStart: '2026-10',
      periodEnd: '2026-10',
    })
  })

  it('takes another wallet for this line only', () => {
    const reading = onReceipt('$dollars 40')
    expect(reading.draft).toMatchObject({ walletId: 'dollars', shopId: 'ak-gaya' })
    expect(reading.fields).toMatchObject({ currency: 'USD', sources: { walletSource: 'typed' } })
  })

  it.each([
    ['shop:bereket_bazaar', 'The shop is set on the receipt.'],
    ['shop:nowhere', 'The shop is set on the receipt.'],
    ['date:12-09', 'The date is set on the receipt.'],
  ])('cannot read %s, and still reads the item after it', (word, reason) => {
    const reading = onReceipt(`40 ${word} potato`)
    expect(reading.draft).toBeUndefined()
    expect(reading.cannotSave).toBe(reason)
    expect(reading.pieces).toEqual([
      expect.objectContaining({ kind: 'amount' }),
      { kind: 'unreadable', start: 3, end: 3 + word.length, reason },
      expect.objectContaining({ kind: 'item', id: 'potato' }),
    ])
  })

  it('takes the people, tags and event of the receipt and says so', () => {
    const { draft, fields } = onReceipt('potato 40')
    expect(draft).toMatchObject({
      personIds: ['wife', 'my-wife'],
      tagIds: ['home-ag'],
      eventId: 'ramadan',
    })
    expect(fields).toMatchObject({
      sources: { peopleSource: 'receipt', tagsSource: 'receipt', eventSource: 'receipt' },
    })
  })

  it('names no source for what neither the receipt nor the line has', () => {
    const { fields } = onReceipt('40', { eventId: null, personIds: [], tagIds: [] })
    expect(fields?.sources.peopleSource).toBeUndefined()
    expect(fields?.sources.tagsSource).toBeUndefined()
    expect(fields?.sources.eventSource).toBeUndefined()
  })

  it('adds people and tags to those of the receipt', () => {
    const { draft, fields } = onReceipt('potato 40 #gift @son')
    expect(draft).toMatchObject({
      personIds: ['wife', 'my-wife', 'son'],
      tagIds: ['home-ag', 'gift'],
    })
    expect(fields).toMatchObject({
      sources: { peopleSource: 'typed', tagsSource: 'typed', eventSource: 'receipt' },
    })
  })

  it('keeps a person or tag the receipt already has once', () => {
    expect(onReceipt('40 #Home-ag @wife').draft).toMatchObject({
      personIds: ['wife', 'my-wife'],
      tagIds: ['home-ag'],
    })
  })

  it('replaces the event', () => {
    const { draft, fields } = onReceipt('40 ^renovation')
    expect(draft).toMatchObject({ eventId: 'renovation' })
    expect(fields).toMatchObject({ sources: { eventSource: 'typed' } })
  })

  it('drops a person and a tag of the receipt, and still reads the item after it', () => {
    const { draft, fields, pieces } = onReceipt('40 #-home-ag @-My_wife potato')
    expect(draft).toMatchObject({ personIds: ['wife'], tagIds: [], itemId: 'potato' })
    expect(fields).toMatchObject({ sources: { peopleSource: 'typed', tagsSource: 'typed' } })
    expect(pieces.slice(1, 3)).toEqual([
      { kind: 'dropped tag', start: 3, end: 12, id: 'home-ag' },
      { kind: 'dropped person', start: 13, end: 22, id: 'my-wife' },
    ])
  })

  it('swaps a tag of the receipt for another one', () => {
    expect(onReceipt('40 #-home-ag #gift').draft).toMatchObject({ tagIds: ['gift'] })
  })

  it.each([
    ['#-gift', 'The receipt has no tag “gift”.'],
    ['#-nowhere', 'The receipt has no tag “nowhere”.'],
    ['@-son', 'The receipt has no person “son”.'],
    ['#-', 'Type a tag name after #-.'],
    ['@-', 'Type a person name after @-.'],
    ['^-ramadan_2026', 'No event “-ramadan 2026”, and a new event name cannot start with -.'],
  ])('cannot read %s', (word, reason) => {
    const reading = onReceipt(`potato 40 ${word}`)
    expect(reading.draft).toBeUndefined()
    expect(reading.cannotSave).toBe(reason)
  })

  it('reports a name being dropped with the names of the receipt only', () => {
    expect(onReceipt('40 #-ho').typing).toEqual({
      list: 'tag',
      start: 5,
      end: 7,
      text: 'ho',
      only: [{ id: 'home-ag', name: 'home-ag' }],
    })
    expect(onReceipt('40 @-').typing).toMatchObject({
      list: 'person',
      start: 5,
      only: [{ name: 'Wife' }, { name: 'My wife' }],
    })
  })

  it('suggests no shops', () => {
    expect(onReceipt('40 shop:ak').typing).toBeUndefined()
  })
})

it('names a typed shop as typed outside a receipt', () => {
  expect(read('shop:ak_gaya 40').fields?.sources.shopSource).toBe('typed')
})

it.each([
  ['#-home-ag', 'Only a quick line of an open receipt can drop a tag.'],
  ['@-wife', 'Only a quick line of an open receipt can drop a person.'],
])('cannot read the drop %s with no receipt open, and suggests nothing for it', (word, reason) => {
  const reading = read(`40 ${word}`)
  expect(reading.draft).toBeUndefined()
  expect(reading.cannotSave).toBe(reason)
  expect(reading.typing).toBeUndefined()
})

it('still reads a tag whose own name starts with a minus', () => {
  const { draft } = readQuickLine({
    text: '40 #-10',
    categories,
    wallets,
    items,
    products,
    people,
    tags: [...tags, { id: 'minus', name: '-10' }],
    events,
    shops,
    units,
    lastUnits,
    lastCategories,
    lastProductCategories,
    date: '2026-12-10',
    walletId: 'cash',
    mainCurrency: 'TMT',
    today: '2026-12-18',
  })
  expect(draft?.tagIds).toEqual(['minus'])
})

const readOnOld = (text: string) =>
  readQuickLine({
    text,
    categories,
    wallets: [...wallets, { id: 'old', name: 'Old', currency: 'USD', archived: 1 }],
    items,
    products,
    people,
    tags,
    events,
    shops,
    units,
    lastUnits,
    lastCategories,
    lastProductCategories,
    date: '2026-12-10',
    walletId: 'old',
    receipt: { shopId: null, eventId: null, personIds: [], tagIds: [] },
    mainCurrency: 'TMT',
    today: '2026-12-18',
  })

describe('on a receipt whose wallet is archived', () => {
  it('reads a line that has its own wallet', () => {
    expect(readOnOld('potato 20 $cash').draft).toMatchObject({ walletId: 'cash', amount: 2000 })
  })

  it('refuses one without, naming the wallet, and still says what it reads', () => {
    const { draft, fields, cannotSave } = readOnOld('potato 20')
    expect(draft).toBeUndefined()
    expect(fields).toMatchObject({ currency: 'USD', values: { itemId: 'potato', walletId: 'old' } })
    expect(cannotSave).toBe(
      '“Old” is archived. Bring it back, type $ and another wallet, or change it on the slip.',
    )
  })

  it('does not take the archived wallet typed on the line', () => {
    expect(readOnOld('potato 20 $old').cannotSave).toBe('No wallet “old”.')
  })
})

describe('reading a quantity', () => {
  const pack = {
    quantity: 2000,
    unitId: 'unit-pack',
    sizeQuantity: 40_000,
    sizeUnitId: 'unit-item',
  }

  it.each([
    ['x2', { quantity: 2000, unitId: null, sizeQuantity: null, sizeUnitId: null }],
    ['x1.21 kg', { quantity: 1210, unitId: 'kg', sizeQuantity: null }],
    ['x1,21 kg', { quantity: 1210, unitId: 'kg' }],
    ['x1.21kg', { quantity: 1210, unitId: 'kg' }],
    ['x5m2', { quantity: 5000, unitId: 'm2' }],
    ['X2 KG', { quantity: 2000, unitId: 'kg' }],
    ['x2 pack (40 item)', pack],
    ['x2pack (40item)', pack],
    ['x2 PACK ( 40 Item )', pack],
    [
      'x1 bottle (0,5 l)',
      { quantity: 1000, unitId: 'unit-bottle', sizeQuantity: 500, sizeUnitId: 'l' },
    ],
  ])('reads %s', (text, fields) => {
    const reading = read(`${text} 20`)
    expect(reading.pieces[0]).toMatchObject({ kind: 'quantity', start: 0, end: text.length })
    expect(reading.fields).toMatchObject({ values: { ...fields, amount: 2000 } })
    expect(reading.draft).toMatchObject(fields)
  })

  it('gives quantity 2, unit pack and size 40 item for "x2 pack (40 item)", and no draft with no amount', () => {
    const reading = read('x2 pack (40 item)')
    expect(reading.pieces).toEqual([{ kind: 'quantity', start: 0, end: 17, ...pack }])
    expect(reading.fields).toMatchObject({ values: pack, sources: { unitSource: 'typed' } })
    expect(reading.draft).toBeUndefined()
    expect(reading.cannotSave).toBe('Add an amount')
  })

  it.each([
    'potato x2 pack (40 item) 20 /taxi',
    'potato 20 x2 pack (40 item) /taxi',
    '/taxi x2 pack (40 item) potato 20',
    '20 potato /taxi x2 pack (40 item)',
    '20 /taxi x2 pack (40 item) potato',
  ])('reads it anywhere on the line: %s', (text) => {
    expect(read(text).draft).toMatchObject({
      ...pack,
      itemId: 'potato',
      categoryId: 'taxi',
      amount: 2000,
    })
  })

  it('needs no item', () => {
    expect(read('/taxi x3 60').draft).toMatchObject({ quantity: 3000, itemId: null, amount: 6000 })
  })

  it('never takes a number with no x for one', () => {
    expect(read('potato 2').draft).toMatchObject({ amount: 200, quantity: null })
  })

  it('reads a word after it that is no unit as the item', () => {
    expect(read('x2 potato 20').draft).toMatchObject({ quantity: 2000, itemId: 'potato' })
    expect(read('x2 labneh cheese 20').draft).toMatchObject({ itemId: 'labneh', unitId: null })
    expect(read('x2 pack labneh cheese 20').draft).toMatchObject({
      itemId: 'labneh',
      unitId: 'unit-pack',
    })
  })

  it('leaves the rest of the line readable', () => {
    expect(read('x2 pack (40 item) 20 ; for (Son)').draft).toMatchObject({
      ...pack,
      note: 'for (Son)',
    })
  })

  const sizeHelp = 'Type a size as a number and a unit, such as (40 item).'
  it.each([
    ['x1.2345', 'x1.2345', 'Use at most 3 decimals.'],
    ['x1.2345 kg', 'x1.2345 kg', 'Use at most 3 decimals.'],
    ['x0 kg', 'x0 kg', 'Type a quantity above zero.'],
    ['x1.2.3', 'x1.2.3', 'Type a number, such as 1.21.'],
    ['x2 (40 item)', 'x2 (40 item)', 'A size needs a unit before it, such as x2 pack (40 item).'],
    ['x2 kg (40 item)', 'x2 kg (40 item)', 'kg is a measure, and only a counted unit has a size.'],
    ['x2 pack (40)', 'x2 pack (40)', 'The size needs its own unit, such as (40 item).'],
    ['x2 pack (0 item)', 'x2 pack (0 item)', 'Type a quantity above zero.'],
    ['x2 pack (1.2345 l)', 'x2 pack (1.2345 l)', 'Use at most 3 decimals.'],
    ['x2 pack (big)', 'x2 pack (big)', sizeHelp],
    ['x2 pack (40 big items)', 'x2 pack (40 big items)', sizeHelp],
    ['x2 pack (40 pice)', 'x2 pack (40 pice)', 'No unit “pice”. Pick one, or choose Create unit …'],
    ['x2pak', 'x2pak', 'No unit “pak”. Pick one, or choose Create unit …'],
    ['x2 pak', 'pak', 'No unit “pak” and no item “pak”. Pick one, or choose Create unit …'],
    [
      'x2 pak potato',
      'pak potato',
      'No unit “pak” and no item “pak potato”. Pick one, or choose Create unit …',
    ],
  ])('marks %s as unreadable, with the reason', (text, marked, reason) => {
    const line = `/taxi ${text} 20`
    expect(unreadable(line)).toEqual([
      {
        kind: 'unreadable',
        start: line.indexOf(marked),
        end: line.indexOf(marked) + marked.length,
        reason,
      },
    ])
    expect(read(line).cannotSave).toBe(reason)
  })

  it('marks a size that is not closed, up to the end of the line or the note', () => {
    expect(unreadable('20 x2 pack (40 item ; note')).toEqual([
      {
        kind: 'unreadable',
        start: 3,
        end: 19,
        reason: 'Close the size with a ), such as (40 item).',
      },
    ])
  })

  it('marks a second quantity', () => {
    expect(unreadable('x2 potato 20 x3 kg')).toEqual([
      { kind: 'unreadable', start: 13, end: 18, reason: 'A line has one quantity.' },
    ])
  })

  it('takes the unit last used with the item, and says so', () => {
    expect(read('potato x1.21 11.64').fields).toMatchObject({
      values: { quantity: 1210, unitId: 'kg' },
      sources: { unitSource: 'item' },
    })
    expect(read('potato x1.21 11.64').draft).toMatchObject({ unitId: 'kg', sizeQuantity: null })
  })

  it('never lets the unit of the item win over a typed one', () => {
    expect(read('potato x500 g 11.64').fields).toMatchObject({
      values: { unitId: 'g' },
      sources: { unitSource: 'typed' },
    })
  })

  it('stores no unit with no typed quantity, and none that is gone', () => {
    const plain = read('potato 11.64')
    expect(plain.fields?.sources.unitSource).toBeUndefined()
    expect(plain.draft).toMatchObject({ quantity: null, unitId: null })
    expect(read('labneh cheese x2 11.64').draft).toMatchObject({ quantity: 2000, unitId: null })
  })

  it('is read on a receipt line too', () => {
    const reading = onReceipt('x2 pack (40 item) 300')
    expect(reading.draft).toMatchObject({ ...pack, amount: 30_000, shopId: 'ak-gaya' })
  })
})

describe('reading a price per unit', () => {
  it('stores 11.64 and 1.21 kg for "potato x1.21 kg *9.62"', () => {
    const reading = read('potato x1.21 kg *9.62')
    expect(reading.pieces.at(-1)).toEqual({
      kind: 'amount',
      start: 16,
      end: 21,
      minor: 1164,
      pricePerUnit: 962,
    })
    expect(reading.fields).toMatchObject({
      values: { amount: 1164 },
      sources: { pricePerUnit: 962 },
    })
    expect(reading.draft).toMatchObject({
      itemId: 'potato',
      amount: 1164,
      quantity: 1210,
      unitId: 'kg',
      priceBeforeDiscount: null,
    })
    expect(reading.draft).not.toHaveProperty('pricePerUnit')
  })

  it.each([
    ['*9.62 potato x1.21 kg', 1164],
    ['potato *9,62 x1.21', 1164],
    ['x1.21 kg *9.62 potato', 1164],
    ['x1.21 kg *5+4.62', 1164],
    ['/taxi x3 *20', 6000],
    // The price is of one pack, not of one piece in it.
    ['x2 pack (40 item) *150', 30_000],
    // Rounded once, after the sum: 1.5 + 1.5 would round to 4.
    ['x0.5 *0.03+0.03', 3],
  ])('works out the amount of %s', (text, amount) => {
    expect(read(text).draft).toMatchObject({ amount })
  })

  it('takes a discount off the amount worked out', () => {
    expect(read('potato x1.21 kg *9.62 -10%').draft).toMatchObject({
      amount: 1048,
      priceBeforeDiscount: 1164,
    })
    expect(read('potato x1.21 kg *9.62 was:12').draft).toMatchObject({
      amount: 1164,
      priceBeforeDiscount: 1200,
    })
    expect(unreadable('potato x1.21 kg *9.62 was:11')[0]?.reason).toBe(
      'The price before discount must be more than the amount.',
    )
  })

  const priceHelp = 'Type the price of one unit straight after *, such as *9.62.'
  it.each([
    ['potato *9.62', '*9.62', 'A price per unit needs a quantity on the line, such as x1.21 kg.'],
    ['x2 potato *', '*', priceHelp],
    ['x2 potato *cheap', '*cheap', priceHelp],
    ['x2 potato *-5', '*-5', priceHelp],
    ['x2 potato *9.625', '*9.625', 'Use at most 2 decimals.'],
    ['x2 potato 20 *9.62', '*9.62', 'A line has one amount.'],
  ])('says why %s cannot be read', (text, piece, reason) => {
    const found = unreadable(text)
    expect(found.map(({ start, end }) => text.slice(start, end))).toEqual([piece])
    expect(read(text).cannotSave).toBe(reason)
    expect(read(text).draft).toBeUndefined()
  })

  it('is read on a receipt line too', () => {
    expect(onReceipt('x1.21 kg *9.62').draft).toMatchObject({ amount: 1164, shopId: 'ak-gaya' })
  })
})

const readExample = (text: string) =>
  readQuickLine({
    text,
    categories,
    wallets: [...wallets, { id: 'home', name: 'Home Balance', currency: 'TMT' }],
    items: [
      ...items,
      { id: 'sleepy', name: 'Sleepy newborn' },
      { id: 'water', name: 'Water' },
      { id: 'pepsi', name: 'Pepsi' },
      { id: 'juice', name: 'Juice' },
    ],
    products,
    people: [...people, { id: 'guests', name: 'Guests' }],
    tags,
    events,
    shops,
    units,
    lastCategories: { ...lastCategories, juice: 'fruits' },
    lastProductCategories,
    lastUnits,
    date: '2026-12-10',
    walletId: 'home',
    receipt: { shopId: 'ak-gaya', eventId: null, personIds: [], tagIds: ['home-ag'] },
    mainCurrency: 'TMT',
    today: '2026-12-18',
  })

describe('the example receipt lines of the feature scope', () => {
  it.each([
    [
      'potato x1.21 kg *9.62',
      { itemId: 'potato', quantity: 1210, unitId: 'kg', amount: 1164, walletId: 'home' },
    ],
    [
      'sleepy newborn x2 pack (40 item) 300 -10%',
      {
        itemId: 'sleepy',
        quantity: 2000,
        unitId: 'unit-pack',
        sizeQuantity: 40_000,
        sizeUnitId: 'unit-item',
        amount: 27_000,
        priceBeforeDiscount: 30_000,
      },
    ],
    [
      'persil 3kg x1 pack 185 was:210',
      {
        itemId: 'powder',
        productId: 'persil',
        quantity: 1000,
        unitId: 'unit-pack',
        amount: 18_500,
        priceBeforeDiscount: 21_000,
      },
    ],
    [
      'water x1 bottle (20 l) 18 $cash',
      {
        itemId: 'water',
        quantity: 1000,
        unitId: 'unit-bottle',
        sizeQuantity: 20_000,
        sizeUnitId: 'l',
        amount: 1800,
        walletId: 'cash',
      },
    ],
    [
      'pepsi x1 bottle 5 @guests',
      {
        itemId: 'pepsi',
        quantity: 1000,
        unitId: 'unit-bottle',
        amount: 500,
        personIds: ['guests'],
      },
    ],
    [
      'kiwi x0.5 kg 14 /fruits_&_veggies',
      {
        itemId: 'kiwi',
        quantity: 500,
        unitId: 'kg',
        amount: 1400,
        categoryId: 'fruits-veggies',
      },
    ],
    [
      'juice x1 item 12 !refund ; returned, was expired',
      {
        itemId: 'juice',
        quantity: 1000,
        unitId: 'unit-item',
        amount: 1200,
        categoryId: 'fruits',
        refund: true,
        note: 'returned, was expired',
      },
    ],
  ])('reads %s', (text, fields) => {
    expect(readExample(text).draft).toMatchObject({
      ...fields,
      shopId: 'ak-gaya',
      tagIds: ['home-ag'],
    })
  })
})

const readSingleExample = (text: string) =>
  readQuickLine({
    text,
    categories: [
      ...categories,
      { id: 'pharmacy', name: 'Pharmacy', kind: 'expense' },
      { id: 'gifts', name: 'Gifts', kind: 'expense' },
      { id: 'barbershop', name: 'Barbershop', kind: 'expense' },
      { id: 'debt', name: 'Debt', kind: null },
    ],
    wallets: [...wallets, { id: 'usd', name: 'USD', currency: 'USD' }],
    items,
    products,
    people: ['father', 'ykjam', 'sisters', 'ali'].map((name) => ({ id: name, name })),
    tags,
    events: [{ id: 'birthday', name: 'Wife birthday' }],
    shops,
    units,
    lastCategories,
    lastProductCategories,
    lastUnits,
    date: '2026-12-10',
    walletId: 'cash',
    mainCurrency: 'TMT',
    today: '2026-12-18',
  })

describe('the example single lines of the feature scope', () => {
  const blank = {
    kind: 'transaction',
    date: '2026-12-10',
    walletId: 'cash',
    itemId: null,
    productId: null,
    quantity: null,
    unitId: null,
    sizeQuantity: null,
    sizeUnitId: null,
    priceBeforeDiscount: null,
    refund: false,
    originalAmount: null,
    originalCurrency: null,
    rate: null,
    periodStart: null,
    periodEnd: null,
    personIds: [],
    tagIds: [],
    eventId: null,
    shopId: null,
    note: '',
    toFinish: false,
  }

  it.each([
    ['/taxi 20+15+20', { categoryId: 'taxi', amount: 5500 }],
    [
      '/pharmacy @father 86 ; blood pressure pills',
      {
        categoryId: 'pharmacy',
        amount: 8600,
        personIds: ['father'],
        note: 'blood pressure pills',
      },
    ],
    [
      '/salary @ykjam 9000 period:2026-11',
      {
        categoryId: 'salary',
        amount: 900_000,
        personIds: ['ykjam'],
        periodStart: '2026-11',
        periodEnd: '2026-11',
      },
    ],
    [
      '/gifts @sisters 900 orig:50usd ^wife_birthday',
      {
        categoryId: 'gifts',
        amount: 90_000,
        personIds: ['sisters'],
        originalAmount: 5000,
        originalCurrency: 'USD',
        eventId: 'birthday',
      },
    ],
    ['/barbershop 40 ?', { categoryId: 'barbershop', amount: 4000, toFinish: true }],
    [
      '/debt @ali -500',
      { categoryId: 'debt', direction: 'out', amount: 50_000, personIds: ['ali'] },
    ],
  ])('reads %s', (text, fields) => {
    expect(readSingleExample(text).draft).toEqual({ ...blank, ...fields })
  })

  it('reads the transfer, which is no transaction', () => {
    const reading = readSingleExample('$usd > $cash 100 = 1950 fee:5 ; exchanged at the bazaar')

    expect(reading.transferDraft).toEqual({
      kind: 'transfer',
      date: '2026-12-10',
      fromWalletId: 'usd',
      toWalletId: 'cash',
      amountOut: 10_000,
      amountIn: 195_000,
      fee: 500,
      tagIds: [],
      note: 'exchanged at the bazaar',
    })
    expect(reading.draft).toBeUndefined()
  })
})

describe('the unit being typed', () => {
  it.each([
    ['20 x2 pa', { start: 6, end: 8, text: 'pa' }],
    ['20 x1.21k', { start: 8, end: 9, text: 'k' }],
    ['20 x2 KG', { start: 6, end: 8, text: 'KG' }],
    ['20 x2 potato', { start: 6, end: 12, text: 'potato' }],
    ['20 x2 pack (40 it', { start: 15, end: 17, text: 'it' }],
    ['20 x2 pack (40it', { start: 14, end: 16, text: 'it' }],
  ])('is the last word of "%s"', (text, typing) => {
    expect(read(text).typing).toEqual({ list: 'unit', ...typing })
  })

  it.each([
    '20 x2',
    '20 x2 ',
    '20 x2 pa ',
    '20 x2 pack (',
    '20 x2 pack (40',
    '20 x2 pack (40 item)',
  ])('is none in "%s"', (text) => {
    expect(read(text).typing).toBeUndefined()
  })

  it('gives way to the item once another word follows', () => {
    expect(read('20 x2 sweet po').typing).toMatchObject({ list: 'item', text: 'sweet po' })
    expect(read('20 x2kg po').typing).toMatchObject({ list: 'item', text: 'po' })
    expect(read('20 x2 kg po').typing).toMatchObject({ list: 'item', text: 'po' })
  })
})

describe('a known name with a number or a unit in it', () => {
  const none = { unitId: null, sizeQuantity: null, sizeUnitId: null }
  const product = (name: string) => ({ id: name, name, itemId: 'powder', ...none })
  const readWith = (text: string, ...names: string[]) =>
    readQuickLine({
      text,
      categories,
      wallets,
      items,
      products: [...products, ...names.map((name) => product(name))],
      people,
      tags,
      events,
      shops,
      units,
      lastCategories,
      lastProductCategories,
      lastUnits,
      date: '2026-12-10',
      walletId: 'cash',
      mainCurrency: 'TMT',
      today: '2026-12-18',
    })

  it.each([
    'persil 3 kg x1 185',
    'x1 PERSIL 3 KG 185',
    '185 x1 persil 3 kg',
    '/taxi persil 3 kg 185 x1',
    '@wife 185 x1 #gift persil  3 kg ; 3 kg',
  ])('is matched whole in "%s"', (text) => {
    expect(readWith(text, 'Persil 3 kg').draft).toMatchObject({
      productId: 'Persil 3 kg',
      itemId: 'powder',
      quantity: 1000,
      amount: 18_500,
    })
  })

  it.each(['7 Up', 'x2 cable', 'M&M 100+20', 'Mix 50 -10% off', 'Tide; 3 kg', 'Set @home'])(
    'may be %s, with an amount after it',
    (name) => {
      expect(readWith(`${name} 5`, name).draft).toMatchObject({ productId: name, amount: 500 })
    },
  )

  it('is the longest one that fits', () => {
    const names = ['Persil 3', 'Persil 3 kg', 'Persil 3 kg box']
    expect(readWith('persil 3 kg 185', ...names).draft?.productId).toBe('Persil 3 kg')
    expect(readWith('persil 3 185', ...names).draft?.productId).toBe('Persil 3')
  })

  it('ends only at the end of a word', () => {
    expect(readWith('persil 3 kgs', 'Persil 3 kg').draft).toBeUndefined()
  })

  it('leaves another name, and numbers after the item, as they are', () => {
    const names = ['Milk 2', '5']
    expect(readWith('potato 2', ...names).draft).toMatchObject({ itemId: 'potato', amount: 200 })
    expect(readWith('potato 5', ...names).draft).toMatchObject({ itemId: 'potato', amount: 500 })
    expect(readWith('oat milk 2', ...names).typing).toBeUndefined()
    expect(readWith('oat milk 2', ...names).draft?.itemId).toBe('new:item:oat milk')
  })

  it('is the name being typed at the end, for the suggestions', () => {
    expect(readWith('185 persil 3 kg', 'Persil 3 kg').typing).toEqual({
      list: 'item',
      start: 4,
      end: 15,
      text: 'persil 3 kg',
    })
  })
})

describe('reading a new name', () => {
  it('takes an unknown bare word or run of words as a new item, in the case typed', () => {
    const reading = read('Oat milk 32')
    const made = newName('item', 'Oat milk')
    expect(reading.pieces[0]).toEqual({
      kind: 'item',
      start: 0,
      end: 8,
      id: made.id,
      newName: made,
    })
    expect(reading.draft).toMatchObject({ itemId: made.id, newNames: [made], toFinish: true })
    expect(reading.cannotSave).toBeUndefined()
  })

  it('takes an unknown marked name as a new person, tag, event or shop', () => {
    const reading = read('@Al #trip ^Eid_2027 shop:Kopetdag tea 5')
    expect(reading.draft).toMatchObject({
      personIds: ['new:person:al'],
      tagIds: ['new:tag:trip'],
      eventId: 'new:event:eid 2027',
      shopId: 'new:shop:kopetdag',
      itemId: 'powder',
      newNames: [
        newName('person', 'Al'),
        newName('tag', 'trip'),
        newName('event', 'Eid 2027'),
        newName('shop', 'Kopetdag'),
      ],
    })
  })

  it('has no names to make on a line with none', () => {
    expect(read('potato 5').draft?.newNames).toBeUndefined()
  })

  it('keeps a new name typed twice once, warns, and still saves', () => {
    const reading = read('@Al @al ^Eid ^eid 20')
    expect(reading.draft).toMatchObject({
      personIds: ['new:person:al'],
      eventId: 'new:event:eid',
      newNames: [newName('person', 'Al'), newName('event', 'Eid')],
    })
    expect(reading.warnings).toEqual(['@al twice, kept once', '^eid twice, kept once'])
  })

  it('holds a new name also while something else stops the line', () => {
    const reading = read('labneh')
    expect(reading.draft).toBeUndefined()
    expect(reading.cannotSave).toBe('Add an amount')
    expect(reading.fields?.values.itemId).toBe('new:item:labneh')
  })

  it('reads a new person on a debt line and a new tag on a transfer line', () => {
    expect(
      read('/debt @Al -500', 'cash', '2026-12-18', [{ id: 'debt', name: 'Debt', kind: null }])
        .draft,
    ).toMatchObject({ personIds: ['new:person:al'], newNames: [newName('person', 'Al')] })
    expect(read('$cash > $home_safe 20 #trip').transferDraft).toMatchObject({
      tagIds: ['new:tag:trip'],
      newNames: [newName('tag', 'trip')],
    })
  })

  it('never takes a category, a wallet or a unit for new', () => {
    for (const text of ['/groceries 14', '$bank 20', 'potato x2 pakc 30', 'x2 pakc 30']) {
      expect(read(text).draft, text).toBeUndefined()
      expect(unreadable(text), text).toHaveLength(1)
    }
    expect(read('x2 pakc 30').cannotSave).toBe(
      'No unit “pakc” and no item “pakc”. Pick one, or choose Create unit …',
    )
  })
})

describe('reading text that is no new name', () => {
  it.each([
    ['/taxi 20 1,84,5', '1,84,5'],
    ['/taxi 20 5.', '5.'],
    ['/taxi 300 10%', '10%'],
    ['/taxi 20 12-18', '12-18'],
    ['/taxi 20 -', '-'],
    ['potato - 5', '-'],
    ['/taxi 1,84,5', '1,84,5'],
    ['/taxi 20.', '20.'],
  ])('takes no word without a letter for a new item: %s', (text, word) => {
    const reading = read(text)
    expect(refusedWords(text)).toEqual([word])
    expect(reading.draft).toBeUndefined()
    expect(reading.cannotSave).toBe(
      `“${word}” is not an amount, and each word of a new item needs a letter.`,
    )
  })

  it('takes a lone & between two words for a part of the name', () => {
    expect(read('fish & chips 5').draft?.newNames).toEqual([newName('item', 'fish & chips')])
  })

  it.each([
    ['& 5', '&'],
    ['& chips 5', '&'],
    ['potato & 5', '&'],
    ['fish & & chips 5', '& &'],
    ['fish - & chips 5', '- &'],
  ])('refuses an & that joins no two words: %s', (text, words) => {
    // The first refused piece, which Enter selects.
    expect(refusedWords(text)[0]).toBe(words)
    expect(read(text).draft).toBeUndefined()
  })

  it('takes only the words without a letter out of a run', () => {
    expect(read('potato - 5').fields?.values.itemId).toBe('potato')
    expect(refusedWords('mango - . 5 /taxi')).toEqual(['- .'])
  })

  it('takes a word with a letter of any script, and a known name whatever is in it', () => {
    expect(read('7up 20').draft?.itemId).toBe('new:item:7up')
    expect(read('чай 20').draft?.itemId).toBe('new:item:чай')
    const items = [{ id: 'juice', name: '100% - 12-18' }]
    expect(
      readQuickLine({
        text: '100% - 12-18 20',
        categories,
        wallets,
        items,
        products: [],
        people,
        tags,
        events,
        shops,
        units,
        lastCategories: {},
        lastProductCategories: {},
        lastUnits: {},
        date: '2026-12-10',
        walletId: 'cash',
        mainCurrency: 'TMT',
        today: '2026-12-18',
      }).draft?.itemId,
    ).toBe('juice')
  })

  it('takes no new item with _ in it', () => {
    const reading = read('olive_oil 20')
    expect(refusedWords('olive_oil 20')).toEqual(['olive_oil'])
    expect(reading.cannotSave).toBe('An item name cannot have _ in it. Use a space.')
  })

  it.each([
    ['@. 20', 'A person name needs a letter or a digit.'],
    ['#! 20', 'A tag name needs a letter or a digit.'],
    ['^% 20', 'An event name needs a letter or a digit.'],
    ['shop:& 20', 'A shop name needs a letter or a digit.'],
    ['^-eid 20', 'No event “-eid”, and a new event name cannot start with -.'],
    ['shop:-bazaar 20', 'No shop “-bazaar”, and a new shop name cannot start with -.'],
  ])('takes no new name in %s', (text, reason) => {
    expect(read(text).cannotSave).toBe(reason)
    expect(read(text).draft).toBeUndefined()
  })

  it('takes a digit for a name of a person, tag, event or shop', () => {
    expect(read('#2026 @7 ^-1x 20').cannotSave).toBe(
      'No event “-1x”, and a new event name cannot start with -.',
    )
    expect(read('#2026 @7 20').draft).toMatchObject({
      tagIds: ['new:tag:2026'],
      personIds: ['new:person:7'],
    })
  })
})

describe('reading a start of a name', () => {
  const starts = [
    { id: 'taxi', name: 'Taxi', kind: 'expense' as const },
    { id: 'taxes', name: 'Taxes', kind: 'expense' as const },
    { id: 'eating-out', name: 'Eating out', kind: 'expense' as const },
  ]
  const readStart = (text: string, more: typeof categories = []) =>
    readWithBuiltIn(text, [...starts, ...more])

  it('finds the only category or wallet whose name it starts, whatever the case', () => {
    expect(readStart('/EATING_O 20').draft?.categoryId).toBe('eating-out')
    expect(readStart('/taxe 20').draft?.categoryId).toBe('taxes')
    expect(readStart('$dol 20').draft?.walletId).toBe('dollars')
    expect(readStart('$home_s 20').draft?.walletId).toBe('home safe')
  })

  it('takes a whole name before a start', () => {
    const tax = { id: 'tax', name: 'Tax', kind: 'expense' as const }
    expect(readStart('/tax 20', [tax]).draft?.categoryId).toBe('tax')
  })

  it('cannot read a start of two or more names, and names them', () => {
    const reading = readStart('/ta 20')
    expect(reading.draft).toBeUndefined()
    expect(reading.cannotSave).toBe('/ta is Taxi or Taxes.')
    expect(readStart('/ta 20', [{ id: 'taco', name: 'Tacos', kind: 'expense' }]).cannotSave).toBe(
      '/ta is Taxi, Taxes or Tacos.',
    )
  })

  it('counts only the start of a name', () => {
    expect(readStart('/out 20').cannotSave).toBe(
      'No category “out”. Categories are added on the Categories page.',
    )
  })

  it.each(['/trans 5', '/corr 5'])('does not find a built-in that refuses typing: %s', (text) => {
    expect(readStart(text).cannotSave).toContain('No category')
  })

  it('finds Debt, which the quick line can type, and Commission', () => {
    expect(readStart('/deb @wife -5').draft?.categoryId).toBe('debt')
    expect(readStart('/comm 5').draft?.categoryId).toBe('commission')
  })

  it('finds no Debt by a start on a receipt, which holds none', () => {
    const desserts = [{ id: 'desserts', name: 'Desserts', kind: 'expense' as const }]
    expect(readOnReceipt('/de 5', desserts).draft?.categoryId).toBe('desserts')
    expect(readOnReceipt('/de 5').cannotSave).toBe(
      'No category “de”. Categories are added on the Categories page.',
    )
    expect(readOnReceipt('/debt 5').cannotSave).toBe(
      'A receipt holds only what was bought. Close it to type a debt.',
    )
    // Where a line can be a debt, Debt stands in the way of the start.
    expect(readStart('/de 5', desserts).cannotSave).toBe('/de is Desserts or Debt.')
  })

  it('does not find by a start an item, person, tag, event or shop, which is new', () => {
    expect(read('pota @wi 5').draft).toMatchObject({
      itemId: 'new:item:pota',
      personIds: ['new:person:wi'],
    })
  })
})
