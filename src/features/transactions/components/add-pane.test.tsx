import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AddPane } from './add-pane'

vi.mock('@/db/database', async () => {
  const { databaseMock } = await import('@/db/test-db')
  return databaseMock()
})
// No query has answered yet.
vi.mock('@/db/use-live-query', () => ({
  useLiveQuery: () => undefined,
  useLiveAnswer: () => ({ rows: undefined, isCurrent: false }),
}))

afterEach(cleanup)

describe('with nothing entered', () => {
  it('waits for no query to say so, as the total would come late and move Clear', () => {
    render(
      <AddPane
        wallets={[{ id: 'cash', name: 'Cash', currency: 'TMT', balance: 0, archived: 0 }]}
        categories={[]}
        items={[]}
        names={{ people: [], tags: [], events: [], shops: [], units: [], products: [] }}
        lastUsed={{ lastCategories: {}, lastProductCategories: {}, lastUnits: {} }}
        rates={{ main: 'TMT', entries: [] }}
        looks={new Map()}
        date="2026-12-18"
        walletId="cash"
        receipt={undefined}
        today="2026-12-18"
        text=""
        adding
      />,
    )

    expect(screen.getByText('0 entered · 0.00 TMT out')).toBeTruthy()
    expect(screen.getByText('Nothing entered yet')).toBeTruthy()
  })
})
