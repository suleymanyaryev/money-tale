import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { BackToList } from './back-to-list'
import { focusFirstControl } from './list-panes'

afterEach(cleanup)

const back = () => screen.getByRole('button', { name: 'Wallets' })
// There is no jest-dom matcher for focus here, so the document is asked.
// eslint-disable-next-line testing-library/no-node-access
const hasFocus = (element: HTMLElement) => document.activeElement === element

it('reads the list’s name and does what it is told on a click', async () => {
  const onClick = vi.fn()
  render(<BackToList label="Wallets" onClick={onClick} />)

  await userEvent.click(back())

  expect(onClick).toHaveBeenCalledOnce()
})

it('is passed over when the pane takes the keyboard', () => {
  render(
    <section aria-label="Wallet">
      <BackToList label="Wallets" onClick={() => {}} />
      <button type="button">Count</button>
    </section>,
  )

  focusFirstControl(screen.getByRole('region', { name: 'Wallet' }))

  expect(hasFocus(screen.getByRole('button', { name: 'Count' }))).toBe(true)
})
