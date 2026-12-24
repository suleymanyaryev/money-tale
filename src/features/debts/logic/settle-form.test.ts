import { expect, it } from 'vitest'
import { checkSettleForm } from './settle-form'

const check = (date: string) =>
  checkSettleForm({ walletId: 'cash', amount: '30', date, note: '' }, 'TMT')

it('takes a real date', () => {
  expect(check('2026-12-18')).toEqual({
    ok: true,
    draft: { walletId: 'cash', amount: 3000, date: '2026-12-18', note: '' },
  })
})

it.each(['', '18.12.2026', '2026-12-32', '18'])('refuses %j as the date', (date) => {
  expect(check(date)).toEqual({
    ok: false,
    errors: { date: 'Type a date, such as 2026-12-18.' },
  })
})
