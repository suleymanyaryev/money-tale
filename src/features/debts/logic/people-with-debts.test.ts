import { expect, it } from 'vitest'
import { peopleWithDebts } from './people-with-debts'

it('puts the balances of one person together, and the people by name in the Turkmen alphabet', () => {
  const people = peopleWithDebts([
    { personId: '1', name: 'Dilşat', currency: 'TMT', debt: 5000 },
    { personId: '2', name: 'Çary', currency: 'TMT', debt: 100 },
    { personId: '3', name: 'ali', currency: 'USD', debt: -300 },
    { personId: '1', name: 'Dilşat', currency: 'USD', debt: -2000 },
  ])
  expect(people).toEqual([
    { id: '3', name: 'ali', balances: [{ currency: 'USD', debt: -300 }] },
    { id: '2', name: 'Çary', balances: [{ currency: 'TMT', debt: 100 }] },
    {
      id: '1',
      name: 'Dilşat',
      balances: [
        { currency: 'TMT', debt: 5000 },
        { currency: 'USD', debt: -2000 },
      ],
    },
  ])
})
