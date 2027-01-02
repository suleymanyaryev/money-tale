import { describe, expect, it } from 'vitest'
import { mergeSuggestions, moveSuggestions, productsOf, readUsualUnit } from './products'

const units = [
  { id: 'kg', name: 'kg' },
  { id: 'g', name: 'g' },
  { id: 'u1', name: 'pack' },
  { id: 'u2', name: 'item' },
]
const none = { unitId: null, sizeQuantity: null, sizeUnitId: null }

describe('the usual unit and size typed in a cell', () => {
  it.each([
    ['', none],
    ['kg', { ...none, unitId: 'kg' }],
    [' PACK ', { ...none, unitId: 'u1' }],
    ['pack (3 kg)', { unitId: 'u1', sizeQuantity: 3000, sizeUnitId: 'kg' }],
    ['pack(40item)', { unitId: 'u1', sizeQuantity: 40_000, sizeUnitId: 'u2' }],
    ['pack ( 0,5 KG )', { unitId: 'u1', sizeQuantity: 500, sizeUnitId: 'kg' }],
  ])('reads %j', (text, usual) => {
    expect(readUsualUnit(text, units)).toEqual({ ok: true, usual })
  })

  it.each([
    ['bot:le', 'no unit'],
    ['pack (3 b;x)', 'no unit “b;x”'],
    ['pack (0 box)', 'must be above zero'],
    ['two words', 'not a unit, such as pack (3 kg)'],
    ['kg (3 g)', 'only a counted unit has a size'],
    ['pack (0 kg)', 'must be above zero'],
    ['pack (3)', 'not a unit, such as pack (3 kg)'],
    ['pack (3 kg', 'not a unit, such as pack (3 kg)'],
    ['(3 kg)', 'not a unit, such as pack (3 kg)'],
    ['2 pack', 'not a unit, such as pack (3 kg)'],
  ])('refuses %j', (text, reason) => {
    expect(readUsualUnit(text, units)).toEqual({ ok: false, reason })
  })

  it.each([
    ['Bottle', 'no unit', 'Bottle'],
    ['bottle (0.5 l)', 'no unit', 'bottle'],
    ['pack (3 box)', 'no unit “box”', 'box'],
    ['bottle (3 box)', 'no unit', 'bottle'],
  ])('refuses %j and gives the unit that is missing', (text, reason, missing) => {
    expect(readUsualUnit(text, units)).toEqual({ ok: false, reason, missing })
  })
})

const items = [
  { id: 'powder', name: 'Washing powder', parentId: null },
  { id: 'soap', name: 'Soap', parentId: null },
  { id: 'dish', name: 'Dish soap', parentId: null },
]
const product = (id: string, name: string, itemId: string) => ({
  ...none,
  id,
  name,
  itemId,
  uses: 0,
})
const persil = product('persil', 'Persil', 'powder')
const products = [
  { ...persil, unitId: 'u1', sizeQuantity: 3000, sizeUnitId: 'kg' },
  product('persl', 'Persl', 'powder'),
  product('gel', 'Persil gel', 'soap'),
]

describe('where a product can go', () => {
  it('is any item but its own, best match first, and nothing is created', () => {
    expect(moveSuggestions('soap', persil, items)).toEqual([
      { name: 'Soap' },
      { name: 'Dish soap' },
    ])
    expect(moveSuggestions('powder', persil, items)).toEqual([])
    expect(moveSuggestions(' ', persil, items)).toEqual([])
  })

  it('is any other product of any item, shown with its item and usual unit', () => {
    expect(mergeSuggestions('pers', products[1]!, products, items, units)).toEqual([
      { name: 'Persil', of: 'Washing powder', usual: 'pack (3 kg)' },
      { name: 'Persil gel', of: 'Soap', usual: '' },
    ])
    expect(mergeSuggestions('', persil, products, items, units)).toEqual([])
  })
})

const productNamed = (name: string, itemId = 'drinks') => ({
  id: name,
  name,
  itemId,
  uses: 0,
  ...none,
})

const namesOf = (names: string[]) =>
  productsOf('drinks', [
    ...names.map((name) => productNamed(name)),
    productNamed('Bread', 'food'),
  ]).map(({ name }) => name)

describe('the products of an item', () => {
  it('are in the Turkmen order, without those of another item', () => {
    expect(namesOf(['Cat', 'Zebra', 'Çaý'])).toEqual(['Cat', 'Çaý', 'Zebra'])
  })

  it('puts a lower-case name with its upper-case one, for Turkmen letters too', () => {
    expect(namesOf(['Cat', 'Zebra', 'çaý gök', 'Çaý'])).toEqual(['Cat', 'Çaý', 'çaý gök', 'Zebra'])
  })
})
