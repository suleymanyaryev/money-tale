import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it } from 'vitest'
import { Pane } from '@/shared/panes/pane'
import { InfoTip } from './info-tip'

afterEach(cleanup)

const reason = 'Saved transactions keep their amounts in TMT.'
const gone = () => waitFor(() => expect(screen.queryByText(reason)).toBeNull())

it('shows its text on a click and hides it on the next', async () => {
  const user = userEvent.setup()
  render(<InfoTip text={reason}>Locked</InfoTip>)
  expect(screen.queryByText(reason)).toBeNull()

  await user.click(screen.getByRole('button', { name: 'Locked' }))
  expect(screen.getByText(reason)).toBeTruthy()

  await user.click(screen.getByRole('button', { name: 'Locked' }))
  await gone()
})

it('is an icon with a name when it has no words', () => {
  render(<InfoTip name="About rates" text={reason} />)
  expect(screen.getByRole('button', { name: 'About rates' })).toBeTruthy()
})

it('opens with Enter and closes with Esc, which leaves the keyboard on its button', async () => {
  const user = userEvent.setup()
  render(
    <Pane start={() => {}}>
      <InfoTip text={reason}>Locked</InfoTip>
      <button type="button">Next</button>
    </Pane>,
  )
  await user.tab()
  await user.keyboard('{Enter}')
  expect(screen.getByText(reason)).toBeTruthy()

  await user.keyboard('{Escape}')
  await gone()
  expect(screen.getByRole('button', { name: 'Locked' }).matches(':focus')).toBe(true)
})

it('closes on a click outside', async () => {
  const user = userEvent.setup()
  render(
    <>
      <InfoTip text={reason}>Locked</InfoTip>
      <button type="button">Elsewhere</button>
    </>,
  )
  await user.click(screen.getByRole('button', { name: 'Locked' }))
  await user.click(screen.getByRole('button', { name: 'Elsewhere' }))
  await gone()
})

it('does not open when the mouse only passes over it', async () => {
  const user = userEvent.setup()
  render(<InfoTip text={reason}>Locked</InfoTip>)
  await user.hover(screen.getByRole('button', { name: 'Locked' }))
  expect(screen.queryByText(reason)).toBeNull()
})
