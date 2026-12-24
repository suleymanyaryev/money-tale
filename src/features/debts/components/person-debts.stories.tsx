import { expect, fn } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { withRouter } from '../../../../.storybook/with-router'
import { PersonDebts } from './person-debts'

const meta = preview.meta({
  component: PersonDebts,
  args: {
    person: { id: 'ali', name: 'Ali', balances: [{ currency: 'TMT', debt: 30_000 }] },
    transactions: [
      {
        id: 't1',
        date: '2026-12-01',
        amount: -50_000,
        currency: 'TMT',
        note: 'for the car repair',
      },
      { id: 't2', date: '2026-12-15', amount: 20_000, currency: 'TMT', note: '' },
    ],
    wallets: [
      { id: 'cash', name: 'Cash', currency: 'TMT', archived: 0, balance: 30_000 },
      { id: 'dollars', name: 'Dollars', currency: 'USD', archived: 0, balance: 30_000 },
    ],
    categories: [],
    onSettle: fn(),
    onForgive: fn(),
  },
  parameters: { layout: 'padded' },
  decorators: [withRouter],
})

export const OneBalance = meta.story()

export const TwoCurrenciesAndACrossing = meta.story({
  args: {
    person: {
      id: 'guests',
      name: 'Guests',
      balances: [
        { currency: 'TMT', debt: 5000 },
        { currency: 'USD', debt: -2000 },
      ],
    },
    transactions: [
      { id: 't1', date: '2026-11-20', amount: -30_000, currency: 'TMT', note: '' },
      {
        id: 't2',
        date: '2026-12-02',
        amount: 2000,
        currency: 'USD',
        note: 'taxi from the airport',
      },
      { id: 't3', date: '2026-12-09', amount: 50_000, currency: 'TMT', note: '' },
      { id: 't4', date: '2026-12-15', amount: -25_000, currency: 'TMT', note: 'the rest in cash' },
    ],
  },
})

export const OneCurrencySettled = meta.story({
  args: {
    transactions: [
      { id: 't1', date: '2026-11-20', amount: 1000, currency: 'USD', note: '' },
      { id: 't2', date: '2026-12-01', amount: -30_000, currency: 'TMT', note: '' },
      { id: 't3', date: '2026-12-02', amount: -1000, currency: 'USD', note: '' },
    ],
  },
})

export const NothingOwed = meta.story({
  args: {
    person: { id: 'oraz', name: 'Oraz', balances: [] },
    transactions: [
      { id: 't1', date: '2026-11-20', amount: 1000, currency: 'USD', note: '' },
      { id: 't2', date: '2026-12-02', amount: -1000, currency: 'USD', note: '' },
    ],
  },
})

const longHistory = {
  person: { id: 'bob', name: 'Bob', balances: [{ currency: 'TMT' as const, debt: 123_456_789 }] },
  transactions: [
    { id: 't1', date: '2026-12-01', amount: -6000, currency: 'TMT' as const, note: '' },
    { id: 't2', date: '2026-12-02', amount: 10_000, currency: 'TMT' as const, note: '' },
    {
      id: 't3',
      date: '2026-12-15',
      amount: -123_460_789,
      currency: 'TMT' as const,
      note: 'for the flat, to be paid back in four parts, the first one when the salary comes',
    },
  ],
}

export const HistoryOnAPhone = meta.story({
  args: longHistory,
  decorators: [(Story) => <div className="w-70">{Story()}</div>],
  play: async ({ canvas }) => {
    const table = canvas.getByRole('table', { name: 'Debt transactions' })
    const frame = table.parentElement!
    await expect(frame.scrollWidth).toBe(frame.clientWidth)
    await expect(canvas.getAllByText('Balance after')[1]).toBeVisible()
    await expect(canvas.getByText(/^for the flat/).clientWidth).toBeGreaterThan(200)
  },
})

export const HistoryInAWideWindow = meta.story({
  args: longHistory,
  decorators: [(Story) => <div className="w-2xl">{Story()}</div>],
  play: async ({ canvas }) => {
    const table = canvas.getByRole('table', { name: 'Debt transactions' })
    const frame = table.parentElement!
    await expect(frame.scrollWidth).toBe(frame.clientWidth)
    await expect(canvas.getByRole('columnheader', { name: 'Balance after' })).toBeVisible()
    const [short, long] = ['you owe 40.00 TMT', 'owes you 1,234,567.89 TMT'].map((text) =>
      canvas.getByText(text),
    )
    await expect(long!.clientHeight).toBe(short!.clientHeight)
  },
})

export const HistoryInASmallWindow = meta.story({
  args: longHistory,
  decorators: [(Story) => <div className="w-153">{Story()}</div>],
  play: async ({ canvas }) => {
    const table = canvas.getByRole('table', { name: 'Debt transactions' })
    const frame = table.parentElement!
    await expect(frame.scrollWidth).toBe(frame.clientWidth)
    await expect(canvas.getByRole('columnheader', { name: 'Balance after' })).toBeVisible()
  },
})
