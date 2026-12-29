import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { ListRow } from './list-row'

afterEach(cleanup)

const row = () => screen.getByRole('button', { name: 'Cash' })
// There is no jest-dom matcher for focus here, so the document is asked.
// eslint-disable-next-line testing-library/no-node-access
const hasFocus = (element: HTMLElement) => document.activeElement === element

it('says whether it is chosen, and takes Tab only as the list’s Tab stop', () => {
  const { rerender } = render(
    <ListRow chosen tabbable onChoose={() => {}}>
      Cash
    </ListRow>,
  )
  expect(row().getAttribute('aria-pressed')).toBe('true')
  expect(row().tabIndex).toBe(0)

  rerender(
    <ListRow chosen={false} tabbable={false} onChoose={() => {}}>
      Cash
    </ListRow>,
  )
  expect(row().getAttribute('aria-pressed')).toBe('false')
  expect(row().tabIndex).toBe(-1)
})

it('takes the keyboard before it chooses, also where a click focuses no button', () => {
  const onChoose = vi.fn(() => hasFocus(row()))
  render(
    <ListRow chosen={false} tabbable onChoose={onChoose}>
      Cash
    </ListRow>,
  )

  // As Safari does: a click that moves no focus by itself.
  fireEvent.click(row())

  expect(onChoose).toHaveReturnedWith(true)
})

it('passes its keys on', async () => {
  const onKeyDown = vi.fn()
  render(
    <ListRow chosen={false} tabbable onChoose={() => {}} onKeyDown={onKeyDown}>
      Cash
    </ListRow>,
  )

  await userEvent.tab()
  await userEvent.keyboard('{ArrowDown}')

  expect(onKeyDown).toHaveBeenLastCalledWith(expect.objectContaining({ key: 'ArrowDown' }))
})
