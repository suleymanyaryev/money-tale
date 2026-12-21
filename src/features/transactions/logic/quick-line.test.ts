import { describe, expect, it } from 'vitest'
import { readQuickLine } from './quick-line'

const categories = [
  { id: 'taxi', name: 'Taxi' },
  { id: 'fruits', name: 'Fruits' },
  { id: 'fruits-veggies', name: 'Fruits & veggies' },
  { id: 'cafe', name: 'Кафе' },
]
const wallets = [
  { id: 'cash', currency: 'TMT' as const },
  { id: 'dollars', currency: 'USD' as const },
]

const read = (text: string, walletId = 'cash') =>
  readQuickLine({ text, categories, wallets, date: '2026-12-18', walletId })

const unreadable = (text: string) =>
  read(text).pieces.filter((piece) => piece.kind === 'unreadable')

describe('reading an amount', () => {
  it('reads a bare number into minor units of the wallet currency', () => {
    expect(read('20').draft).toEqual({
      date: '2026-12-18',
      walletId: 'cash',
      amount: 2000,
      categoryId: null,
      note: '',
      toFinish: false,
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

  it('cannot save without a wallet', () => {
    expect(read('20', 'nowhere').cannotSave).toBe('Choose a wallet')
  })
})

describe('reading a category', () => {
  it('reads / and a known name, whatever its letter case', () => {
    const reading = read('/taxi 20')
    expect(reading.pieces).toEqual([
      { kind: 'category', start: 0, end: 5, categoryId: 'taxi' },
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

  it('lets the longest known name win', () => {
    expect(read('/fruits & veggies 14').draft?.categoryId).toBe('fruits-veggies')
    expect(read('/fruits 14').draft?.categoryId).toBe('fruits')
  })

  it('leaves the words after the longest known name unread, and saves nothing', () => {
    const reading = read('/fruits & veggies kiwi 14')
    expect(reading.pieces[0]).toEqual({
      kind: 'category',
      start: 0,
      end: 17,
      categoryId: 'fruits-veggies',
    })
    expect(unreadable('/fruits & veggies kiwi 14')).toHaveLength(1)
    expect(reading.draft).toBeUndefined()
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

  it('refuses an empty name after /', () => {
    expect(unreadable('/ 20')[0]?.reason).toBe('Type a category name after /.')
  })
})

describe('reading what it does not know yet', () => {
  it('marks other text unreadable and saves nothing', () => {
    const reading = read('potato 11.64')
    expect(reading.pieces[0]).toMatchObject({ kind: 'unreadable', start: 0, end: 6 })
    expect(reading.draft).toBeUndefined()
    expect(reading.cannotSave).toBe('Only an amount and /category can be read so far.')
  })
})
