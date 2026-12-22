import { describe, expect, it } from 'vitest'
import { lastBoughtText, lastPrice, lastPriceText, type Purchase } from './last-price'

const bought = (extra: Partial<Purchase> = {}): Purchase => ({
  amount: -920,
  currency: 'TMT',
  quantity: 1000,
  unitId: 'kg',
  sizeQuantity: null,
  sizeUnitId: null,
  shopId: 'ak-gaya',
  date: '2026-12-12',
  createdAt: '2026-12-12T10:00:00.000Z',
  ...extra,
})

const noUnit = { quantity: null, unitId: null, sizeQuantity: null, sizeUnitId: null }

const line = {
  ...noUnit,
  currency: 'TMT' as const,
  shopId: 'ak-gaya' as string | null,
  date: '2026-12-18',
}

const packOf = (size: number, sizeUnitId: string) => ({
  unitId: 'pack',
  sizeQuantity: size * 1000,
  sizeUnitId,
})

describe('which purchase counts', () => {
  const kamil = bought({ amount: -880, shopId: 'kamil', date: '2026-12-15' })

  it('is the newest at the shop of the line, though a newer one is elsewhere', () => {
    const older = bought({ amount: -700, date: '2026-12-01' })

    expect(lastPrice([kamil, bought(), older], line)).toEqual({
      price: 920,
      unitId: 'kg',
      shopId: 'ak-gaya',
      date: '2026-12-12',
      isShopOfLine: true,
    })
  })

  it('is the newest anywhere, with its shop and date, when this shop has none', () => {
    const last = { price: 880, shopId: 'kamil', date: '2026-12-15', isShopOfLine: false }

    expect(lastPrice([kamil, bought()], { ...line, shopId: 'bazaar' })).toMatchObject(last)
    expect(lastPrice([kamil, bought()], { ...line, shopId: null })).toMatchObject(last)
  })

  it('is the newest anywhere when what this shop sold does not compare', () => {
    const packHere = bought({ unitId: 'pack' })

    expect(lastPrice([kamil, packHere], line)).toMatchObject({ price: 880, isShopOfLine: false })
  })

  it('is not one in another currency', () => {
    const dollars = bought({ currency: 'USD', date: '2026-12-16' })

    expect(lastPrice([dollars], line)).toBeUndefined()
    expect(lastPrice([dollars, bought()], line)).toMatchObject({ price: 920 })
  })

  it('is none with no purchase', () => {
    expect(lastPrice([], line)).toBeUndefined()
  })

  it('is one before the line: not a later one, and not the line itself', () => {
    const later = bought({ amount: -990, date: '2026-12-19' })
    const self = bought({ amount: -950, date: '2026-12-18', createdAt: '2026-12-18T10:00:00.000Z' })
    const before = bought({
      amount: -930,
      date: '2026-12-18',
      createdAt: '2026-12-18T09:00:00.000Z',
    })
    const purchases = [later, self, before]

    expect(lastPrice(purchases, { ...line, createdAt: self.createdAt })).toMatchObject({
      price: 930,
    })
    // A line that is not saved yet comes after all of its day.
    expect(lastPrice(purchases, line)).toMatchObject({ price: 950 })
  })
})

describe('what compares', () => {
  it.each([
    ['500 g with 1 kg', { unitId: 'g', quantity: 500_000 }, { unitId: 'kg' }, 1840, 'kg'],
    ['1 kg with 500 g', { unitId: 'kg' }, { unitId: 'g', quantity: 500_000 }, 920, 'kg'],
    ['330 ml with 1 l', { unitId: 'ml', quantity: 330_000 }, { unitId: 'l' }, 2788, 'l'],
    ['a pack of 3 kg with 1 kg', packOf(3, 'kg'), { unitId: 'kg' }, 307, 'kg'],
    ['1 kg with a pack of 500 g', { unitId: 'kg' }, packOf(500, 'g'), 460, 'pack'],
    ['a pack of 40 with a pack of 56', packOf(40, 'item'), packOf(56, 'item'), 1288, 'pack'],
    ['a pack of 40 with single items', packOf(40, 'item'), { unitId: 'item' }, 23, 'item'],
    ['a pack with a pack', { unitId: 'pack', quantity: 2000 }, { unitId: 'pack' }, 460, 'pack'],
    ['no unit with no unit', { unitId: null }, { unitId: null }, 920, null],
  ])('%s', (_name, purchase, own, price, unitId) => {
    expect(lastPrice([bought(purchase)], { ...line, quantity: 1000, ...own })).toMatchObject({
      price,
      unitId,
    })
  })

  it.each([
    ['a pack never with a kilogram', { unitId: 'pack' }, { unitId: 'kg' }],
    ['a kilogram never with a pack', { unitId: 'kg' }, { unitId: 'pack' }],
    ['a pack with a size never with one without', packOf(3, 'kg'), { unitId: 'pack' }],
    ['a kilogram never with a litre', { unitId: 'kg' }, { unitId: 'l' }],
    ['a pack never with a bottle', { unitId: 'pack' }, { unitId: 'bottle' }],
    ['a unit never with a quantity that has none', { unitId: 'kg' }, { unitId: null }],
  ])('%s', (_name, purchase, own) => {
    expect(lastPrice([bought(purchase)], { ...line, quantity: 1000, ...own })).toBeUndefined()
  })

  it('skips a newer purchase that does not compare', () => {
    const pack = bought({ unitId: 'pack', date: '2026-12-15' })

    expect(lastPrice([pack, bought()], { ...line, unitId: 'kg' })).toMatchObject({ price: 920 })
  })
})

describe('a line with no quantity yet', () => {
  it('takes the unit of the newest purchase', () => {
    const packs = bought({ amount: -6000, quantity: 2000, ...packOf(3, 'kg') })

    expect(lastPrice([packs], line)).toMatchObject({ price: 3000, unitId: 'pack' })
  })

  it('takes the base of the kind for a measure', () => {
    const grams = bought({ amount: -460, quantity: 500_000, unitId: 'g' })

    expect(lastPrice([grams], line)).toMatchObject({ price: 920, unitId: 'kg' })
  })
})

describe('the proposed amount', () => {
  const packs = [bought({ amount: -30_000, quantity: 2000, unitId: 'pack' })]
  const twoPacks = { ...line, unitId: 'pack', quantity: 2000 }

  it('is the quantity times the last price', () => {
    expect(lastPrice(packs, twoPacks)?.proposal).toBe(30_000)
    expect(lastPrice(packs, { ...twoPacks, quantity: 1500 })?.proposal).toBe(22_500)
  })

  it('is rounded once, from the price that was really paid', () => {
    const threePacks = [bought({ amount: -1000, quantity: 3000, unitId: 'pack' })]

    expect(lastPrice(threePacks, { ...twoPacks, quantity: 3000 })).toMatchObject({
      price: 333,
      proposal: 1000,
    })
    expect(lastPrice(threePacks, twoPacks)?.proposal).toBe(667)
  })

  it('rounds a half up', () => {
    const twoPacksBought = [bought({ amount: -101, quantity: 2000, unitId: 'pack' })]

    expect(lastPrice(twoPacksBought, { ...twoPacks, quantity: 1000 })).toMatchObject({
      price: 51,
      proposal: 51,
    })
  })

  it('follows the size of the line', () => {
    const pack = [bought({ amount: -4000, ...packOf(40, 'item') })]

    expect(lastPrice(pack, { ...line, quantity: 2000, ...packOf(56, 'item') })?.proposal).toBe(
      11_200,
    )
  })

  it.each([
    ['for a measure', [bought()], { unitId: 'kg' }],
    ['for a quantity with no unit', [bought({ unitId: null })], { unitId: null }],
    ['with no quantity', packs, { quantity: null }],
    ['with an amount on the line', packs, { amount: 500 }],
    ['when it would be zero', [bought({ amount: -1, quantity: 9000, unitId: 'pack' })], {}],
  ])('is missing %s', (_name, purchases, own) => {
    const last = lastPrice(purchases, { ...twoPacks, ...own })

    expect(last).toBeDefined()
    expect(last?.proposal).toBeUndefined()
  })
})

describe('how the price of the line compares', () => {
  const kilos = { ...line, quantity: 1210, unitId: 'kg' }
  const change = (amount: number | null, own = {}, purchase = {}) =>
    lastPrice([bought(purchase)], { ...kilos, amount, ...own })?.change

  it.each([
    ['dearer', { than: 'dearer', percent: 5 }, -1164],
    ['cheaper', { than: 'cheaper', percent: 10 }, -1002],
    ['equal', { than: 'equal', percent: 0 }, -1113],
  ])('is %s', (_name, expected, amount) => {
    expect(change(amount)).toEqual(expected)
  })

  it('is worked out in the same unit', () => {
    expect(change(-506, { quantity: 500_000, unitId: 'g' })).toEqual({
      than: 'dearer',
      percent: 10,
    })
    expect(change(-1840, { quantity: 1000, ...packOf(2, 'kg') })).toEqual({
      than: 'equal',
      percent: 0,
    })
  })

  it('is equal when both prices are written the same', () => {
    expect(
      change(
        -333,
        { quantity: 1000, unitId: 'pack' },
        { amount: -1000, quantity: 3000, unitId: 'pack' },
      ),
    ).toEqual({ than: 'equal', percent: 0 })
  })

  it('is not equal when it is less than half a percent', () => {
    expect(change(-923, { quantity: 1000 })).toEqual({ than: 'dearer', percent: 0 })
  })

  it('is missing with no amount, with no quantity and for money in', () => {
    expect(change(null)).toBeUndefined()
    expect(change(-1164, { quantity: null })).toBeUndefined()
    expect(change(1164)).toBeUndefined()
  })
})

describe('the text', () => {
  const names = {
    units: [{ id: 'kg', name: 'kg' }],
    shops: [{ id: 'kamil', name: 'Kamil' }],
  }
  const last = {
    price: 920,
    unitId: 'kg' as string | null,
    shopId: 'kamil' as string | null,
    date: '2026-12-02',
    isShopOfLine: false,
  }
  const text = (extra = {}) => lastPriceText({ ...last, ...extra }, names, line)

  it('says the price, the shop and the day', () => {
    expect(text()).toBe('last 9.20/kg at Kamil, 2 Dec')
    expect(text({ isShopOfLine: true })).toBe('last 9.20/kg here, 2 Dec')
  })

  it('leaves out a unit or a shop the purchase does not have', () => {
    expect(text({ unitId: null })).toBe('last 9.20 at Kamil, 2 Dec')
    expect(text({ shopId: null })).toBe('last 9.20/kg, 2 Dec')
  })

  it('names the shop for the grid, after the price and how it compares', () => {
    const bought = (extra = {}) => lastBoughtText({ ...last, ...extra }, names, line)
    const change = { than: 'dearer' as const, percent: 5 }

    expect(bought()).toBe('9.20/kg, Kamil, 2 Dec')
    expect(bought({ isShopOfLine: true, change })).toBe('9.20/kg ▲ 5 %, Kamil, 2 Dec')
    expect(bought({ shopId: null, change: { ...change, percent: 0 } })).toBe(
      '9.20/kg ▲ <1 %, 2 Dec',
    )
  })

  it('has the year of a day in another year', () => {
    expect(text({ date: '2025-12-02' })).toBe('last 9.20/kg at Kamil, 2 Dec 2025')
  })
})
