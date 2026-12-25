import { describe, expect, it } from 'vitest'
import { readQuickLine } from './quick-line'
import type { ReceiptValues } from './read-pieces'

const read = (text: string, receipt?: ReceiptValues) =>
  readQuickLine({
    text,
    categories: [
      { id: 'taxi', name: 'Taxi', kind: 'expense' },
      { id: 'transfer', name: 'Transfer', kind: null },
    ],
    wallets: [
      { id: 'cash', name: 'Cash', currency: 'TMT' },
      { id: 'home', name: 'Home balance', currency: 'TMT' },
      { id: 'card', name: 'Card', currency: 'TMT' },
      { id: 'dollars', name: 'Dollars', currency: 'USD' },
      { id: 'dollars-2', name: 'Dollars 2', currency: 'USD' },
      { id: 'euros', name: 'Euros', currency: 'EUR' },
      { id: 'old', name: 'Old', currency: 'TMT', archived: 1 },
      { id: 'arrowed', name: 'Bank>Home', currency: 'TMT' },
    ],
    items: [{ id: 'potato', name: 'Potato' }],
    products: [
      {
        id: 'persil',
        name: 'Persil',
        itemId: 'powder',
        unitId: null,
        sizeQuantity: null,
        sizeUnitId: null,
      },
    ],
    people: [{ id: 'wife', name: 'Wife' }],
    tags: [
      { id: 'home-ag', name: 'home-ag' },
      { id: 'gift', name: 'gift' },
    ],
    events: [{ id: 'ramadan', name: 'Ramadan' }],
    shops: [{ id: 'ak-gaya', name: 'Ak gaya' }],
    units: [{ id: 'kg', name: 'kg' }],
    lastCategories: { potato: 'taxi' },
    lastProductCategories: {},
    lastUnits: {},
    date: '2026-12-10',
    walletId: 'card',
    receipt,
    mainCurrency: 'TMT',
    today: '2026-12-18',
  })

/** The text of each unreadable piece with its reason. */
const refused = (text: string, receipt?: ReceiptValues) =>
  read(text, receipt).pieces.flatMap((piece) =>
    piece.kind === 'unreadable' ? [[text.slice(piece.start, piece.end), piece.reason]] : [],
  )

/** The list that the name at the end of a transfer line is suggested from. */
const typing = (word: string) => read(`$cash > $home_balance 520 ${word}`).typing?.list

describe('a transfer line', () => {
  it('reads two wallets, the amount, and the date at the top', () => {
    const reading = read('$cash > $home_balance 520')

    expect(reading.transferDraft).toEqual({
      kind: 'transfer',
      date: '2026-12-10',
      fromWalletId: 'cash',
      toWalletId: 'home',
      amountOut: 52_000,
      amountIn: null,
      tagIds: [],
      note: '',
    })
    expect(reading.transferFields).toMatchObject({ currency: 'TMT', dateSource: 'top' })
    expect(reading.cannotSave).toBeUndefined()
  })

  it('is never an ordinary line too, and an ordinary line is never a transfer', () => {
    const transfer = read('$cash > $home_balance 520')
    expect([transfer.draft, transfer.fields]).toEqual([undefined, undefined])
    const ordinary = read('/taxi 20')
    expect([ordinary.transferDraft, ordinary.transferFields]).toEqual([undefined, undefined])
  })

  it('adds a sum up as the amount', () => {
    expect(read('$cash > $home_balance 200+320').transferDraft?.amountOut).toBe(52_000)
  })

  it('reads the amount in the from wallet’s currency', () => {
    const reading = read('$dollars > $dollars_2 100')
    expect(reading.transferFields?.currency).toBe('USD')
    expect(reading.transferDraft?.amountOut).toBe(10_000)
    expect(refused('$dollars > $dollars_2 1.005')).toEqual([['1.005', 'Use at most 2 decimals.']])
  })

  it('takes a date, tags and a note after the wallets, in any order', () => {
    expect(
      read('$cash > $home_balance #gift date:12-17 520 #home-ag ; for the roof').transferDraft,
    ).toEqual({
      kind: 'transfer',
      date: '2026-12-17',
      fromWalletId: 'cash',
      toWalletId: 'home',
      amountOut: 52_000,
      amountIn: null,
      tagIds: ['gift', 'home-ag'],
      note: 'for the roof',
    })
  })

  it('takes a fee in the from wallet’s currency, anywhere after the wallets', () => {
    expect(read('$cash > $home_balance 520 fee:5').transferDraft).toMatchObject({
      amountOut: 52_000,
      fee: 500,
    })
    const reading = read('$dollars > $dollars_2 fee:1,25 #gift 100 ; at the bank')
    expect(reading.transferDraft).toMatchObject({ amountOut: 10_000, fee: 125 })
    expect(reading.transferFields).toMatchObject({ currency: 'USD', fee: 125 })
    expect(read('$cash > $home_balance 520').transferDraft?.fee).toBeUndefined()
  })

  it.each([
    ['fee:', 'Type what the bank took after fee:, such as fee:5.'],
    ['fee:five', 'Type what the bank took after fee:, such as fee:5.'],
    ['fee:-5', 'Type what the bank took after fee:, such as fee:5.'],
    ['fee:0', 'A fee must be above zero.'],
    ['fee:0.00', 'A fee must be above zero.'],
    ['fee:1.005', 'Use at most 2 decimals.'],
  ])('refuses %s', (piece, reason) => {
    expect(refused(`$cash > $home_balance 520 ${piece}`)).toEqual([[piece, reason]])
    expect(read(`$cash > $home_balance 520 ${piece}`).cannotSave).toBe(reason)
  })

  it('keeps a tag typed twice once and says so', () => {
    const reading = read('$cash > $home_balance 520 #gift #gift')
    expect(reading.transferDraft?.tagIds).toEqual(['gift'])
    expect(reading.warnings).toEqual(['#gift twice, kept once'])
  })

  it.each(['$cash>$home_balance 520', '$cash >$home_balance 520', '$cash> $home_balance 520'])(
    'needs no space around >, as in %s',
    (text) => {
      expect(read(text).transferDraft).toEqual(read('$cash > $home_balance 520').transferDraft)
    },
  )

  it.each([
    ['$dollars 100>$cash 1950', '$dollars 100 > $cash 1950'],
    ['$cash 520>$card', '$cash 520 > $card'],
    ['$dollars>$cash=1950 100', '$dollars > $cash = 1950 100'],
    ['$dollars 100=1950>$cash', '$dollars 100 = 1950 > $cash'],
  ])('reads %s as %s', (glued, spaced) => {
    // The first has two amounts and no =, so it is refused, but as a transfer and never an expense.
    const { transferFields, transferDraft, cannotSave } = read(spaced)
    expect(transferFields?.toWalletId).toBeDefined()
    expect(read(glued).draft).toBeUndefined()
    expect(read(glued).transferFields).toEqual(transferFields)
    expect(read(glued).cannotSave).toBe(cannotSave)
    expect(read(glued).transferDraft).toEqual(transferDraft)
  })

  it.each(['$cash 520 > $Bank>Home', '$cash 520>$Bank>Home'])(
    'keeps the > of a wallet named whole: %s',
    (text) => {
      expect(read(text).transferDraft?.toWalletId).toBe('arrowed')
    },
  )

  it.each(['$dollars>$cash 100=1950', '$dollars > $cash 100 =1950', '$dollars > $cash 100= 1950'])(
    'needs no space around =, as in %s',
    (text) => {
      const spaced = read('$dollars > $cash 100 = 1950').transferDraft
      expect(spaced?.amountIn).toBe(195_000)
      expect(read(text).transferDraft).toEqual(spaced)
    },
  )

  it('takes a sum and a grouped number on both sides of =', () => {
    expect(read('$dollars>$cash 60+40=1,950').transferDraft).toMatchObject({
      amountOut: 10_000,
      amountIn: 195_000,
    })
  })

  it('keeps the > that is part of the name of a wallet', () => {
    expect(read('$bank>home > $cash 5').transferDraft?.fromWalletId).toBe('arrowed')
    expect(read('$cash > $Bank>Home 5').transferDraft?.toWalletId).toBe('arrowed')
  })

  it('suggests a wallet for the name typed straight after >', () => {
    expect(read('$cash>$ho').typing).toEqual({ list: 'wallet', start: 7, end: 9, text: 'ho' })
  })

  it.each([
    ['potato 20 = 5', '= 5'],
    ['potato 20=5', '=5'],
    ['taxi 20 = 5', '= 5'],
  ])('still refuses = on a line that is no transfer, as in %s', (text, piece) => {
    const reason = 'Only a transfer has =, such as $usd > $cash 100 = 1950.'
    expect(refused(text)).toEqual([[piece, reason]])
    expect(read(text).cannotSave).toBe(reason)
  })

  it.each(['a>b', 'x=y', '1=x', '#a>b', '/a=1'])('leaves %s as one word', (word) => {
    expect(read(word).pieces).toEqual([expect.objectContaining({ start: 0, end: word.length })])
  })

  it('cannot be saved without an amount', () => {
    const reading = read('$cash > $home_balance')
    expect(reading.transferDraft).toBeUndefined()
    expect(reading.cannotSave).toBe('Add an amount')
    expect(refused('$cash > $home_balance')).toEqual([])
  })

  it.each([
    ['$cash > $cash 520', '$cash', 'A transfer is between two different wallets.'],
    ['> $cash 520', '>', 'Type $ and a wallet before >, such as $cash > $home 520.'],
    ['$cash > 520', '>', 'Type $ and a wallet after >, such as $cash > $home 520.'],
    ['$old > $cash 520', '$old', 'No wallet “old”.'],
    ['$cash > $old 520', '$old', 'No wallet “old”.'],
    ['$cash > $ 520', '$', 'Type a wallet name after $.'],
    ['$cash > $home_balance $card 520', '$card', 'A line has one wallet after >.'],
    ['$cash $card > $home_balance 520', '$card', 'A line has one wallet before >.'],
    ['$cash > $home_balance > 520', '>', 'A line has one >.'],
    ['$cash > $home_balance 520 30', '30', 'A line has one amount.'],
    ['$cash > $home_balance 520 fee:5 fee:5', 'fee:5', 'A line has one fee.'],
    ['$cash > $home_balance 520 potato', 'potato', 'A transfer has no item.'],
    ['$cash > $home_balance 520 persil', 'persil', 'A transfer has no item.'],
    ['$cash > $home_balance 520 /taxi', '/taxi', 'A transfer has no category.'],
    ['$cash > $home_balance 520 @wife', '@wife', 'A transfer has no person.'],
    ['$cash > $home_balance 520 ^ramadan', '^ramadan', 'A transfer has no event.'],
    ['$cash > $home_balance 520 shop:ak_gaya', 'shop:ak_gaya', 'A transfer has no shop.'],
    ['$cash > $home_balance 520 x2 kg', 'x2 kg', 'A transfer has no quantity.'],
    ['$cash > $home_balance 520 was:600', 'was:600', 'A transfer has no discount.'],
    ['$cash > $home_balance 520 -10%', '-10%', 'A transfer has no discount.'],
    ['$cash > $home_balance 520 period:2026-10', 'period:2026-10', 'A transfer has no period.'],
    ['$cash > $home_balance 520 ?', '?', 'A transfer has no ? mark.'],
    ['$cash > $home_balance 520 flour 5kg', 'flour 5kg', 'A transfer has no item.'],
    ['$cash > $home_balance 520 @ali', '@ali', 'A transfer has no person.'],
    ['$cash > $home_balance 520 @', '@', 'A transfer has no person.'],
    ['$cash > $home_balance 520 ^nowruz', '^nowruz', 'A transfer has no event.'],
    ['$cash > $home_balance 520 shop:bazaar', 'shop:bazaar', 'A transfer has no shop.'],
    ['$cash > $home_balance 520 /food', '/food', 'A transfer has no category.'],
    ['$cash > $home_balance 520 *3', '*3', 'A transfer has no price per unit.'],
    ['$cash > $home_balance 520 x2.5.1', 'x2.5.1', 'A transfer has no quantity.'],
    ['$cash > $home_balance 520 was:x', 'was:x', 'A transfer has no discount.'],
    ['$cash > $home_balance 520 orig:50', 'orig:50', 'A transfer has no original amount.'],
    ['$cash > $home_balance 520 period:10', 'period:10', 'A transfer has no period.'],
    ['$cash > $home_balance 520 !back', '!back', 'A transfer has no !refund mark.'],
  ])('%s marks its own piece', (text, piece, reason) => {
    expect(refused(text)).toEqual([[piece, reason]])
    expect(read(text).cannotSave).toBe(reason)
    expect(read(text).transferDraft).toBeUndefined()
  })

  it.each([
    ['$dollars > $cash 100 = 1950', 10_000, 195_000],
    ['$dollars > $cash = 1950.5 100', 10_000, 195_050],
    ['$dollars > $cash 100 = 1900+50', 10_000, 195_000],
    ['$dollars > $cash 100 rate:19.5', 10_000, 195_000],
    ['$cash > $dollars 1950 rate:19,5', 195_000, 10_000],
    ['$cash > $dollars rate:19.5 1950', 195_000, 10_000],
    // 0.01 × 19.5 is 0.195, and 0.05 ÷ 0.2 is 0.25.
    ['$dollars > $cash 0.01 rate:19.5', 1, 20],
    ['$cash > $dollars 0.05 rate:0.2', 5, 25],
    // 0.01 ÷ 0.08 is 0.125.
    ['$cash > $dollars 0.01 rate:0.08', 1, 13],
    ['$dollars > $euros 100 = 92', 10_000, 9200],
  ])('%s is an exchange of %i for %i', (text, amountOut, amountIn) => {
    expect(refused(text)).toEqual([])
    expect(read(text).transferDraft).toMatchObject({ amountOut, amountIn })
  })

  it('takes a fee on an exchange, in the from wallet’s currency', () => {
    expect(read('$dollars > $cash 100 = 1950 fee:5').transferDraft).toEqual({
      kind: 'transfer',
      date: '2026-12-10',
      fromWalletId: 'dollars',
      toWalletId: 'cash',
      amountOut: 10_000,
      amountIn: 195_000,
      fee: 500,
      tagIds: [],
      note: '',
    })
  })

  it('knows which of the amount in and the rate was worked out', () => {
    const rate = { of: 'USD', in: 'TMT', rate: 19.5 }
    expect(read('$dollars > $cash 100 = 1950').transferFields).toMatchObject({
      toCurrency: 'TMT',
      amountIn: 195_000,
      transferRate: rate,
      rateSource: 'worked out',
    })
    expect(read('$cash > $dollars 1950 = 100').transferFields?.transferRate).toEqual(rate)
    expect(read('$cash > $dollars 1950 rate:19.5').transferFields).toMatchObject({
      toCurrency: 'USD',
      amountIn: 10_000,
      transferRate: rate,
      rateSource: 'typed',
    })
  })

  it('shows the rate with neither wallet in the main currency per one unit that left', () => {
    expect(read('$dollars > $euros 100 = 92').transferFields?.transferRate).toEqual({
      of: 'USD',
      in: 'EUR',
      rate: 0.92,
    })
  })

  it('cannot save an exchange with neither the amount in nor a rate, and shows both forms', () => {
    const reading = read('$dollars > $cash 100')
    expect(reading.transferDraft).toBeUndefined()
    expect(reading.cannotSave).toBe(
      'Add what arrived, such as = 1950, or the rate, such as rate:19.5',
    )
    expect(refused('$dollars > $cash 100')).toEqual([])
    expect(read('$dollars > $cash').cannotSave).toBe('Add an amount')
    expect(read('$dollars > $euros 100').cannotSave).toBe('Add what arrived, such as = 1950')
  })

  it.each([
    [
      '$dollars > $cash 100 = 1950 rate:19.5',
      'rate:19.5',
      'A transfer has = or rate:, not both. The rate is worked out from the two amounts.',
    ],
    [
      '$dollars > $euros 100 rate:0.92',
      'rate:0.92',
      'Neither wallet is in TMT. Type what arrived instead, such as = 1950.',
    ],
    [
      '$cash > $home_balance 520 = 520',
      '= 520',
      'Both wallets are in TMT, so what leaves is what arrives.',
    ],
    [
      '$dollars > $dollars_2 100 rate:19.5',
      'rate:19.5',
      'Both wallets are in USD, so what leaves is what arrives.',
    ],
    ['$dollars > $cash 100 = 19.555', '= 19.555', 'Use at most 2 decimals.'],
    ['$dollars > $cash 100 =', '=', 'Type what arrived after =, such as = 1950.'],
    ['$dollars > $cash 100 =abc', '=abc', 'Type what arrived after =, such as = 1950.'],
    ['$dollars > $cash 100 = 1950 = 5', '= 5', 'A line has one amount after =.'],
    ['$dollars > $cash 100 rate:0', 'rate:0', 'A rate must be above zero.'],
    ['/taxi 100 = 1950', '= 1950', 'Only a transfer has =, such as $usd > $cash 100 = 1950.'],
  ])('%s marks the piece that cannot be there', (text, piece, reason) => {
    expect(refused(text)).toEqual([[piece, reason]])
    expect(read(text)).toMatchObject({ cannotSave: reason })
    expect(read(text).transferDraft ?? read(text).draft).toBeUndefined()
  })

  it.each(['!refund', 'orig:50tmt', 'orig:50usd', 'rate:19.5'])('refuses %s', (piece) => {
    const [first] = refused(`$cash > $home_balance 520 ${piece}`)
    expect(first?.[0]).toBe(piece)
  })

  it('refuses a price per unit also beside its quantity', () => {
    expect(refused('$cash > $home_balance x2 *3')).toEqual([
      ['x2', 'A transfer has no quantity.'],
      ['*3', 'A transfer has no price per unit.'],
    ])
  })

  it('refuses each of two names it never has for the same reason', () => {
    expect(refused('$cash > $home_balance 520 potato /food flour')).toEqual([
      ['potato', 'A transfer has no item.'],
      ['/food', 'A transfer has no category.'],
      ['flour', 'A transfer has no item.'],
    ])
  })

  it('keeps the own reason of a piece it may have, and of a word that is no field', () => {
    expect(refused('$cash > $home_balance 5.005 $nowhere fee:x foo:1')).toEqual([
      ['5.005', 'Use at most 2 decimals.'],
      ['$nowhere', 'No wallet “nowhere”.'],
      ['fee:x', 'Type what the bank took after fee:, such as fee:5.'],
      ['foo:1', '“foo:” is not a field.'],
    ])
  })

  it('has names to suggest only for a wallet and a tag', () => {
    expect(['$ca', '#ne'].map((word) => typing(word))).toEqual(['wallet', 'tag'])
    expect(['flo', '@al', '^no', 'shop:b', '/ta', 'x2 kg'].map((word) => typing(word))).toEqual(
      Array.from({ length: 6 }),
    )
  })

  it('says that a transfer has no refund mark', () => {
    expect(read('$cash > $home_balance 520 !refund').cannotSave).toBe(
      'A transfer has no !refund mark.',
    )
  })

  it('cannot be saved while a receipt is open', () => {
    const receipt = { shopId: null, eventId: 'ramadan', personIds: ['wife'], tagIds: ['gift'] }
    const reason = 'A receipt holds only what was bought. Close it to type a transfer.'

    expect(refused('$cash > $home_balance 520', receipt)).toEqual([['>', reason]])
    expect(read('$cash > $home_balance 520', receipt)).toMatchObject({ cannotSave: reason })
    expect(read('$cash > $home_balance 520', receipt).transferDraft).toBeUndefined()
  })

  it('suggests wallets on both sides', () => {
    expect(read('$ca').typing).toMatchObject({ list: 'wallet', text: 'ca' })
    expect(read('$cash > $ho').typing).toMatchObject({ list: 'wallet', text: 'ho', start: 9 })
  })
})
