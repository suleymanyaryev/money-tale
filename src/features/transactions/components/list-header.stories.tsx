import type { ComponentProps } from 'react'
import { expect, fn, mocked, screen, waitFor, within } from 'storybook/test'
import { useLiveQuery } from '@/db/use-live-query'
import { useCommandStore } from '@/shared/commands/commands'
import preview from '../../../../.storybook/preview'
import type { Filter } from '../logic/filters'
import { useSearchLine } from '../stores/search-line'
import { ListHeader } from './list-header'
import { SearchLine } from './search-line'

const lists: ComponentProps<typeof SearchLine>['lists'] = {
  category: [{ id: 'taxi', name: 'Taxi', kind: 'expense', parentId: null }],
  item: [],
  person: [],
  tag: [{ id: 'home-ag', name: 'home-ag' }],
  event: [],
  shop: [],
  wallet: [],
}

const searchLine = (filters: Filter[]) => (
  <SearchLine filters={filters} starting={[]} lists={lists} edit={fn()} clear={fn()} />
)

const meta = preview.meta({
  component: ListHeader,
  args: {
    wallets: [
      { id: 'cash', name: 'Cash TMT', currency: 'TMT', balance: -90_000 },
      { id: 'card', name: 'Card TMT', currency: 'TMT', balance: 861_550 },
      { id: 'usd', name: 'Cash USD', currency: 'USD', balance: 30_000 },
    ],
    walletId: 'cash',
    searchLine: searchLine([]),
    isSearching: false,
    balance: -90_000,
    currency: 'TMT',
    missingRates: [],
    months: [
      { month: '2026-10', title: 'October' },
      { month: '2026-11', title: 'Last month' },
      { month: '2026-12', title: 'This month' },
    ],
    month: '2026-12',
  },
  parameters: {
    // Base UI puts them around an open popup. They hand the focus on, and never keep it.
    a11y: { context: { exclude: ['[data-base-ui-focus-guard]'] } },
  },
  beforeEach: () => useSearchLine.setState({ draft: '', focus: false }),
  decorators: [
    // With room below for the open list. The width of the column at the narrowest desktop width.
    (Story) => <div className="min-h-96 w-[329px] bg-sunk p-3.5">{Story()}</div>,
  ],
})

const placeBelow = (input: HTMLElement) =>
  input
    .closest('header')!
    .querySelector(':scope [aria-label="Balance shown"]')!
    .getBoundingClientRect().top

export const NoFocus = meta.story({
  play: async ({ canvas }) => {
    const wallet = canvas.getByRole('combobox', { name: 'Wallet shown' })
    await expect(wallet).toHaveTextContent(/^Cash TMT$/)
    const add = canvas.getByRole('button', { name: 'Add' }).getBoundingClientRect()
    const { left, right } = wallet.getBoundingClientRect()
    const column = canvas.getByRole('textbox', { name: 'Search' }).getBoundingClientRect()
    await expect([left, add.right]).toEqual([column.left, column.right])
    await expect(add.left - right).toBe(8)
  },
})

export const AllWallets = meta.story({
  args: { walletId: undefined, balance: 1_356_550 },
})

export const OpenList = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('combobox', { name: 'Wallet shown' }))
    await waitFor(() =>
      expect(screen.getAllByRole('option').map(({ textContent }) => textContent)).toEqual([
        'All wallets',
        'Cash TMT −900.00 TMT',
        'Card TMT 8,615.50 TMT',
        'Cash USD 300.00 USD',
      ]),
    )
  },
})

export const FocusWithTheHint = meta.story({
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole('textbox', { name: 'Search' })
    const before = placeBelow(input)
    await userEvent.click(input)
    await expect(canvas.getByText(/^Enter adds/)).toBeVisible()
    await expect(placeBelow(input)).toBe(before)
  },
})

export const AReason = meta.story({
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole('textbox', { name: 'Search' })
    const before = placeBelow(input)
    await userEvent.type(input, '/taksi ')
    await expect(canvas.getByRole('status')).toHaveTextContent('No category “taksi”.')
    await expect(placeBelow(input)).toBe(before)
    await userEvent.tab()
    await expect(placeBelow(input)).toBe(before)
  },
})

export const ASearchWithFilters = meta.story({
  args: {
    isSearching: true,
    month: '2026-11',
    searchLine: searchLine([
      { field: 'category', value: 'taxi' },
      { field: 'tag', value: 'home-ag' },
    ]),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('listitem')).toHaveLength(2)
    const month = canvas.getByRole('button', { name: 'Last month', pressed: true })
    await expect(month).toBeDisabled()
  },
})

export const OnAPhone = meta.story({
  globals: { viewport: { value: 'mobile1' } },
  play: async ({ canvas }) => {
    const wallet = canvas.getByRole('combobox', { name: 'Wallet shown' })
    await expect(wallet).toHaveDisplayValue('Cash TMT')
    await expect(within(wallet).getByRole('option', { name: 'Card TMT' })).toBeInTheDocument()
  },
})

/** As once a scanning endpoint has passed its tests. */
const withScanning = (armed: boolean) => () => {
  mocked(useLiveQuery).mockReturnValue([
    {
      value: JSON.stringify({
        model: 'reader-1',
        connectionTest: { ok: true },
        imageTest: { ok: true },
      }),
    },
  ])
  useCommandStore.setState({
    armed,
    groups: new Map([
      [
        Symbol('scan'),
        [
          { id: 'scan-receipt', title: 'Scan a receipt', shortcut: 'prefix m', run: fn() },
          { id: 'add-transactions', title: 'Add transactions', shortcut: 'prefix n', run: fn() },
        ],
      ],
    ]),
  })
  return () => {
    mocked(useLiveQuery).mockReset()
    useCommandStore.setState({ armed: false, groups: new Map() })
  }
}

export const WithScan = meta.story({
  beforeEach: withScanning(false),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Scan a receipt' })).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Add' })).toBeVisible()
  },
})

export const WithScanArmed = meta.story({
  beforeEach: withScanning(true),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Scan a receipt' })).toHaveTextContent('M')
  },
})
