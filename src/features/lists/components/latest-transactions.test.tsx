import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { LatestTransactions } from './latest-transactions'

afterEach(cleanup)

describe('latest transactions that are not read yet', () => {
  it.each([true, false])('are only the heading, when deletable is %s', (deletable) => {
    const { container } = render(
      <LatestTransactions transactions={undefined} deletable={deletable} />,
    )
    expect(screen.getByRole('heading', { name: 'Latest transactions' })).toBeTruthy()
    expect(container.textContent).toBe('Latest transactions')
  })
})
