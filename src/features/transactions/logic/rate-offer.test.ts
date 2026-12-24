import { describe, expect, it } from 'vitest'
import type { RateList } from '@/shared/money/list-rate'
import { rateOffer } from './rate-offer'

const rates: RateList = {
  main: 'TMT',
  entries: [
    { currency: 'EUR', rate: 22, startDate: '2026-12-01' },
    { currency: 'USD', rate: 19.2, startDate: '2026-12-01' },
    { currency: 'USD', rate: 19.4, startDate: '2026-12-10' },
  ],
}
const usd = (amount: number) => ({ currency: 'USD', amount }) as const
const tmt = (amount: number) => ({ currency: 'TMT', amount }) as const
const eur = (amount: number) => ({ currency: 'EUR', amount }) as const
const date = '2026-12-18'

describe('the offer to make a rate current', () => {
  it('is the main currency amount divided by the other, whichever of them left', () => {
    const offer = {
      currency: 'USD',
      rate: 19.5,
      startDate: date,
      text: '1 USD = 19.5 TMT (your rate: 19.4). Make it the current rate?',
    }
    expect(rateOffer({ date, out: usd(10_000), into: tmt(195_000) }, rates)).toEqual(offer)
    expect(rateOffer({ date, out: tmt(195_000), into: usd(10_000) }, rates)).toEqual(offer)
  })

  it('says no rate of the list when it has none on the date', () => {
    expect(
      rateOffer(
        { date, out: usd(10_000), into: tmt(195_000) },
        { main: 'TMT', entries: [{ currency: 'EUR', rate: 22, startDate: '2026-12-01' }] },
      ),
    ).toMatchObject({ rate: 19.5, text: '1 USD = 19.5 TMT. Make it the current rate?' })
  })

  it('is not made at the rate of the list', () => {
    expect(rateOffer({ date, out: usd(10_000), into: tmt(194_000) }, rates)).toBeUndefined()
  })

  it('is not made when only the rounding of an amount makes the rate differ', () => {
    // 1000 / 19.4 is 51.546…, so the two amounts read as 19.3986.
    expect(rateOffer({ date, out: tmt(100_000), into: usd(5155) }, rates)).toBeUndefined()
    // 0.33 * 19.4 is 6.402.
    expect(rateOffer({ date, out: usd(33), into: tmt(640) }, rates)).toBeUndefined()
  })

  it('goes by the typed rate itself, also when the amounts round to the list’s', () => {
    // 0.10 USD at 19.42 is 1.942 TMT, so 1.94 arrives, as it would at 19.4.
    const exchange = { date, out: usd(10), into: tmt(194) }
    expect(rateOffer({ ...exchange, typedRate: 19.42 }, rates)).toMatchObject({ rate: 19.42 })
    expect(rateOffer({ ...exchange, typedRate: 19.4 }, rates)).toBeUndefined()
    expect(rateOffer(exchange, rates)).toBeUndefined()
  })

  it('is not made when a rate of the same currency starts after the date', () => {
    const exchange = { out: usd(10_000), into: tmt(195_000) }
    expect(rateOffer({ date: '2026-12-09', ...exchange }, rates)).toBeUndefined()
    expect(rateOffer({ date: '2026-12-10', ...exchange }, rates)).toMatchObject({
      startDate: '2026-12-10',
    })
    expect(
      rateOffer({ date: '2026-12-05', out: eur(10_000), into: tmt(230_000) }, rates),
    ).toMatchObject({ currency: 'EUR', rate: 23 })
  })

  it('is not made when neither wallet holds the main currency, or both do', () => {
    expect(rateOffer({ date, out: usd(10_000), into: eur(9200) }, rates)).toBeUndefined()
    expect(rateOffer({ date, out: tmt(10_000), into: tmt(10_000) }, rates)).toBeUndefined()
  })
})
