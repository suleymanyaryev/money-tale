import { describe, expect, it } from 'vitest'
import { readQuickLine, type ReceiptValues } from './quick-line'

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
      { id: 'old', name: 'Old', currency: 'TMT', archived: 1 },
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

describe('a transfer line', () => {
  it('reads two wallets, the amount, and the date at the top', () => {
    const reading = read('$cash > $home_balance 520')

    expect(reading.transferDraft).toEqual({
      date: '2026-12-10',
      fromWalletId: 'cash',
      toWalletId: 'home',
      amountOut: 52_000,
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
      date: '2026-12-17',
      fromWalletId: 'cash',
      toWalletId: 'home',
      amountOut: 52_000,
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
    ['$cash >$home_balance 520', '>$home_balance', 'Put a space on each side of >.'],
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
  ])('%s marks its own piece', (text, piece, reason) => {
    expect(refused(text)).toEqual([[piece, reason]])
    expect(read(text).cannotSave).toBe(reason)
    expect(read(text).transferDraft).toBeUndefined()
  })

  it.each(['!refund', 'orig:50tmt', 'orig:50usd', 'rate:19.5'])('refuses %s', (piece) => {
    const [first] = refused(`$cash > $home_balance 520 ${piece}`)
    expect(first?.[0]).toBe(piece)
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
