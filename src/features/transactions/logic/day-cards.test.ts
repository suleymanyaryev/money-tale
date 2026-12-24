import { describe, expect, it } from 'vitest'
import { dayCards, type MonthTransaction } from './day-cards'

const row = (id: string, date: string, amount: number, rate = 1): MonthTransaction => ({
  id,
  date,
  walletId: 'w',
  amount,
  rate,
  rateTyped: 0,
  categoryId: null,
  itemId: null,
  productId: null,
  personIds: [],
  tagIds: [],
  eventId: null,
  shopId: null,
  note: '',
  toFinish: 0,
  priceBeforeDiscount: null,
  refund: 0,
  quantity: null,
  unitId: null,
  sizeQuantity: null,
  sizeUnitId: null,
  periodStart: null,
  periodEnd: null,
  originalAmount: null,
  originalCurrency: null,
  createdAt: id,
  receiptId: null,
  position: null,
  transferId: null,
  otherId: null,
  otherWalletId: null,
  otherAmount: null,
})

const folding = { openId: undefined, unfolded: {}, startUnfolded: false }

describe('day cards', () => {
  it('groups rows by day in the order given, keeping each day’s rows in order', () => {
    const rows = [
      row('a', '2026-12-18', -100),
      row('b', '2026-12-18', -200),
      row('c', '2026-12-02', 50),
    ]
    const cards = dayCards(rows, '2026-12-20', true, folding)

    expect(cards.map((card) => card.date)).toEqual(['2026-12-18', '2026-12-02'])
    expect(cards[0]?.rows.map((r) => r.id)).toEqual(['a', 'b'])
  })

  it('writes the day number, weekday, month and year', () => {
    const [card] = dayCards([row('a', '2026-12-18', -100)], '2026-12-20', true, folding)

    expect(card).toMatchObject({ day: '18', title: 'Friday', monthYear: 'December 2026' })
  })

  it('says Today and Yesterday for those days, also across a month end', () => {
    const cards = dayCards(
      [row('a', '2027-01-01', -1), row('b', '2026-12-31', -1), row('c', '2026-12-30', -1)],
      '2027-01-01',
      true,
      folding,
    )

    expect(cards.map((card) => card.title)).toEqual(['Today', 'Yesterday', 'Wednesday'])
  })

  it('totals a day in the main currency with each row’s own stored rate', () => {
    const [card] = dayCards(
      [
        row('a', '2026-12-18', -1000, 19.5),
        row('b', '2026-12-18', 250, 1),
        row('c', '2026-12-18', -3, 0.5),
      ],
      '2026-12-20',
      true,
      folding,
    )

    // -19500 + 250 - 2 (1.5 rounds away from zero)
    expect(card?.total).toBe(-19_252)
  })

  it('totals a day in the wallet’s own currency when one wallet is shown', () => {
    const [card] = dayCards(
      [row('a', '2026-12-18', -1000, 19.5), row('b', '2026-12-18', 250, 19.5)],
      '2026-12-20',
      false,
      folding,
    )

    expect(card?.total).toBe(-750)
  })

  it('lowers what a day spent by a refund', () => {
    const rows = [row('a', '2026-12-18', -5000), { ...row('b', '2026-12-18', 1200), refund: 1 }]

    expect(dayCards(rows, '2026-12-20', true, folding)[0]?.total).toBe(-3800)
  })

  it('leaves a transfer out of the total of all wallets, and counts the half of one wallet', () => {
    const half = { transferId: 't1', categoryId: 'transfer' }
    const out = { ...row('out', '2026-12-18', -52_000), ...half }
    const into = { ...row('into', '2026-12-18', 52_000, 1.5), ...half }
    const taxi = row('taxi', '2026-12-18', -100)

    expect(dayCards([taxi, out, into], '2026-12-20', true, folding)[0]?.total).toBe(-100)
    expect(dayCards([taxi, out], '2026-12-20', false, folding)[0]?.total).toBe(-52_100)
  })

  it('leaves debt transactions out of the total of all wallets, and counts them in one wallet', () => {
    const lent = { ...row('lent', '2026-12-18', -50_000), categoryId: 'debt' }
    const back = { ...row('back', '2026-12-18', 20_000), categoryId: 'debt' }
    const taxi = row('taxi', '2026-12-18', -100)

    expect(dayCards([taxi, lent, back], '2026-12-20', true, folding)[0]?.total).toBe(-100)
    expect(dayCards([taxi, lent, back], '2026-12-20', false, folding)[0]?.total).toBe(-30_100)
  })

  it('counts the fee of a transfer in the total, with all wallets and with one', () => {
    const half = { transferId: 't1', categoryId: 'transfer' }
    const out = { ...row('out', '2026-12-18', -52_000), ...half }
    const into = { ...row('into', '2026-12-18', 52_000), ...half }
    const fee = { ...row('fee', '2026-12-18', -500), ...half, categoryId: 'commission' }

    expect(dayCards([out, into, fee], '2026-12-20', true, folding)[0]?.total).toBe(-500)
    expect(dayCards([out, fee], '2026-12-20', false, folding)[0]?.total).toBe(-52_500)
  })

  it('counts a correction by its sign, with all wallets and with one', () => {
    const missing = { ...row('a', '2026-12-18', -1250, 2), categoryId: 'correction' }
    const found = { ...row('b', '2026-12-18', 700, 2), categoryId: 'correction' }

    expect(dayCards([missing, found], '2026-12-20', true, folding)[0]?.total).toBe(-1100)
    expect(dayCards([missing, found], '2026-12-20', false, folding)[0]?.total).toBe(-550)
  })

  it('gives no cards for no rows', () => {
    expect(dayCards([], '2026-12-20', true, folding)).toEqual([])
  })
})
