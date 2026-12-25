import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it } from 'vitest'
import { Pane } from './pane'

afterEach(cleanup)

function TwoPanes({ secondUsable }: { secondUsable: boolean }) {
  return (
    <>
      <section aria-label="First">
        <Pane number={1} start={() => {}}>
          <button type="button">First</button>
        </Pane>
      </section>
      <section aria-label="Second">
        <Pane number={2} usable={secondUsable} start={() => {}}>
          <button type="button">Second</button>
        </Pane>
      </section>
    </>
  )
}

const borderOf = (pane: string) =>
  within(screen.getByRole('region', { name: pane })).queryByTestId('focus-border')

it('draws no border on the focused pane while it is the only usable one', async () => {
  render(<TwoPanes secondUsable={false} />)
  await userEvent.click(screen.getByRole('button', { name: 'First' }))

  expect(borderOf('First')).toBeNull()
})

it('draws the border on the focused pane only, while two panes are usable', async () => {
  render(<TwoPanes secondUsable />)
  await userEvent.click(screen.getByRole('button', { name: 'First' }))
  expect(borderOf('First')).not.toBeNull()
  expect(borderOf('Second')).toBeNull()

  await userEvent.click(screen.getByRole('button', { name: 'Second' }))
  expect(borderOf('First')).toBeNull()
  expect(borderOf('Second')).not.toBeNull()
})

it('shows the border when a second pane becomes usable, and takes it away when it closes', async () => {
  const { rerender } = render(<TwoPanes secondUsable={false} />)
  await userEvent.click(screen.getByRole('button', { name: 'First' }))

  rerender(<TwoPanes secondUsable />)
  expect(borderOf('First')).not.toBeNull()

  rerender(<TwoPanes secondUsable={false} />)
  expect(borderOf('First')).toBeNull()
})
