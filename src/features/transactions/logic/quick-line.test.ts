import { describe, expect, it } from 'vitest'
import { readQuickLine } from './quick-line'

const categories = [
  { id: 'taxi', name: 'Taxi' },
  { id: 'fruits', name: 'Fruits' },
  { id: 'fruits-veggies', name: 'Fruits & veggies' },
  { id: 'cafe', name: 'Кафе' },
]
const wallets = [
  { id: 'cash', name: 'Cash', currency: 'TMT' as const },
  { id: 'dollars', name: 'Dollars', currency: 'USD' as const },
  { id: 'home safe', name: 'Home safe', currency: 'TMT' as const },
]

const read = (text: string, walletId = 'cash', today = '2026-12-18') =>
  readQuickLine({ text, categories, wallets, date: '2026-12-10', walletId, today })

const unreadable = (text: string) =>
  read(text).pieces.filter((piece) => piece.kind === 'unreadable')

describe('reading an amount', () => {
  it('reads a bare number into minor units of the wallet currency', () => {
    expect(read('20').draft).toEqual({
      date: '2026-12-10',
      walletId: 'cash',
      amount: 2000,
      categoryId: null,
      note: '',
      toFinish: true,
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

describe('reading bare text', () => {
  it('marks it unreadable and says items come next, saving nothing', () => {
    const reading = read('potato 11.64')
    expect(reading.pieces[0]).toEqual({
      kind: 'unreadable',
      start: 0,
      end: 6,
      reason: 'Items come next. Bare text cannot be read yet.',
    })
    expect(reading.draft).toBeUndefined()
    expect(reading.cannotSave).toBe('Items come next. Bare text cannot be read yet.')
  })

  it('lets a name run until the next marker or number', () => {
    expect(unreadable('labneh cheese 32 /taxi')).toHaveLength(1)
    expect(read('labneh cheese 32 /taxi').pieces[0]).toMatchObject({ start: 0, end: 13 })
  })
})

describe('reading a wallet', () => {
  it('reads $ and a known name for this line only, whatever its letter case', () => {
    const reading = read('$DOLLARS 20')
    expect(reading.pieces[0]).toEqual({ kind: 'wallet', start: 0, end: 8, walletId: 'dollars' })
    expect(reading.draft).toMatchObject({ walletId: 'dollars', amount: 2000 })
  })

  it('lets the longest known name win', () => {
    expect(read('$home safe 20').draft?.walletId).toBe('home safe')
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
      walletId: 'cash',
      walletSource: 'top',
      date: '2026-12-10',
      dateSource: 'top',
    })
    expect(read('20 $dollars date:12-01').fields).toMatchObject({
      walletId: 'dollars',
      walletSource: 'typed',
      date: '2026-12-01',
      dateSource: 'typed',
    })
  })

  it('shows the fields of a line that cannot be saved yet', () => {
    expect(read('/taxi').fields).toMatchObject({ categoryId: 'taxi', amount: undefined })
  })
})

describe('reading to finish', () => {
  it('reads a lone ? as the mark', () => {
    const reading = read('/taxi 20 ?')
    expect(reading.pieces[2]).toEqual({ kind: 'finish', start: 9, end: 10 })
    expect(reading.draft).toMatchObject({ categoryId: 'taxi', toFinish: true })
    expect(reading.fields).toMatchObject({ toFinish: true, toFinishSource: 'typed' })
  })

  it('does not mark a line that has a category', () => {
    expect(read('/taxi 20').draft?.toFinish).toBe(false)
  })

  it('marks a line with no category, and says why', () => {
    expect(read('20').fields).toMatchObject({ toFinish: true, toFinishSource: 'no category' })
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

  it('keeps unknown text out of the note', () => {
    expect(read('20 potato').draft).toBeUndefined()
    expect(read('20 potato').fields?.note).toBeUndefined()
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

describe('reading pieces of later milestones', () => {
  it.each([
    ['@wife', 'People come in milestone 5.'],
    ['#bribe', 'Tags come in milestone 5.'],
    ['^ramadan', 'Events come in milestone 5.'],
    ['shop:ak gaya', 'Shops come in milestone 5.'],
    ['x2', 'Quantity comes in milestone 7.'],
    ['x1.21 kg', 'Quantity comes in milestone 7.'],
    ['*9.62', 'Price per unit comes in milestone 7.'],
    ['was:25', 'Discounts come in milestone 6.'],
    ['-10%', 'Discounts come in milestone 6.'],
    ['!refund', 'Refunds come in milestone 8.'],
    ['>', 'Transfers come in milestone 8.'],
    ['period:2026-10', 'Periods come in milestone 8.'],
    ['orig:50usd', 'The original amount comes in milestone 8.'],
    ['rate:19.5', 'A rate on a line comes in milestone 8.'],
    ['fee:5', 'A transfer fee comes in milestone 8.'],
  ])('names the milestone of %s', (piece, reason) => {
    const reading = read(`20 ${piece}`)
    expect(reading.draft).toBeUndefined()
    expect(reading.pieces[1]).toEqual({
      kind: 'unreadable',
      start: 3,
      end: 3 + piece.length,
      reason,
    })
  })

  it('says an unknown name: is not a field', () => {
    expect(unreadable('20 colour:red')[0]?.reason).toBe('“colour:” is not a field.')
  })

  it('does not take a word that only starts with x for a quantity', () => {
    expect(unreadable('20 xylophone')[0]?.reason).toBe(
      'Items come next. Bare text cannot be read yet.',
    )
  })

  it('reads a negative number as no amount at all', () => {
    expect(read('-20').draft).toBeUndefined()
  })
})
