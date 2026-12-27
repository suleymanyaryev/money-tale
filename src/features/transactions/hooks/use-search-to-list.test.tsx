import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { useCommandStore } from '@/shared/commands/commands'
import { usePaneStore } from '@/shared/panes/pane-moves'
import { transactionStop } from '../logic/day-entries'
import { useSearchLine } from '../stores/search-line'
import { useSearchToList } from './use-search-to-list'

function Matches({ isSettled }: { isSettled: boolean }) {
  useSearchToList(isSettled)
  return (
    <>
      <input aria-label="Search commands" />
      <section aria-label="Transactions">
        <button type="button" tabIndex={0} id={transactionStop('ride')}>
          ride
        </button>
      </section>
    </>
  )
}

beforeEach(() => {
  usePaneStore.setState({ activeNumber: 1 })
  useSearchLine.setState({ toList: true })
})
afterEach(() => {
  cleanup()
  usePaneStore.setState({ activeNumber: undefined })
  useSearchLine.setState({ toList: false })
  useCommandStore.setState({ paletteOpen: false })
})

const row = () => screen.getByRole('button', { name: 'ride' })
const palette = () => screen.getByRole('textbox', { name: 'Search commands' })

it('gives the keyboard to a row once the matches are there', () => {
  const { rerender } = render(<Matches isSettled={false} />)
  expect(row().matches(':focus')).toBe(false)
  rerender(<Matches isSettled />)
  expect(row().matches(':focus')).toBe(true)
})

it('leaves the keyboard in the palette when it was opened before the matches came', () => {
  const { rerender } = render(<Matches isSettled={false} />)
  act(() => useCommandStore.setState({ paletteOpen: true }))
  palette().focus()
  rerender(<Matches isSettled />)
  expect(palette().matches(':focus')).toBe(true)

  act(() => useCommandStore.setState({ paletteOpen: false }))
  expect(row().matches(':focus')).toBe(false)
})
