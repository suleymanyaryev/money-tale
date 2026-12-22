import { describe, expect, it } from 'vitest'
import { gridRows } from './grid-rows'

const saved = {
  id: 't1',
  date: '2026-12-10',
  walletId: 'card',
  amount: -500,
  rate: 1,
  categoryId: 'taxi',
  itemId: 'potato',
  personIds: ['wife'],
  tagIds: ['gift'],
  eventId: 'ramadan',
  shopId: 'ak-gaya',
  note: 'x',
  toFinish: 1,
  priceBeforeDiscount: -600,
  createdAt: 'a',
}
const top = { date: '2026-12-18', walletId: 'cash' }
const empty = { itemId: null, amount: null, categoryId: null, note: '' }

describe('the rows of the batch grid', () => {
  it('follow the order of the batch, with saved rows and empty rows between each other', () => {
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

  it('show a saved transaction as it is stored', () => {
    expect(gridRows(['t1'], [saved], {}, top)).toEqual([
      {
        id: 't1',
        saved: true,
        date: '2026-12-10',
        itemId: 'potato',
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
