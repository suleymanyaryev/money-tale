import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { Combobox } from './combobox'

const names = ['Labneh cheese', 'Cherry', 'Kitchen towel', 'Potato']
const onSave = vi.fn()
const onBack = vi.fn()

function Form({ start = '' }: { start?: string }) {
  const [value, setValue] = useState(start)
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        onSave()
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          onBack()
        }
      }}
    >
      <Combobox
        label="Merge into"
        placeholder="Choose an item"
        options={names.map((name) => ({ value: name, label: name }))}
        value={value}
        onChange={setValue}
      />
      <p>Value: {value}</p>
      <button type="submit">Save</button>
    </form>
  )
}

beforeEach(() => {
  onSave.mockReset()
  onBack.mockReset()
})
afterEach(cleanup)

const field = () => screen.getByRole<HTMLInputElement>('combobox')
const offered = () => screen.queryAllByRole('option').map(({ textContent }) => textContent)

function start(value?: string) {
  render(<Form start={value} />)
  field().focus()
  return userEvent.setup()
}

it('narrows the list to the typed text, marks the letters and highlights the first', async () => {
  const user = start()
  await user.keyboard('CHE')
  expect(offered()).toEqual(['Labneh cheese', 'Cherry', 'Kitchen towel'])
  expect(
    // eslint-disable-next-line testing-library/no-node-access -- The marked letters are found by their element, as they have no role or name.
    screen.getAllByRole('option').map((option) => option.querySelector('mark')?.textContent),
  ).toEqual(['che', 'Che', 'che'])
  await user.keyboard('{ArrowDown}{Enter}')
  expect(screen.getByText('Value: Cherry')).toBeTruthy()
  expect(field().value).toBe('Cherry')
  expect(onSave).not.toHaveBeenCalled()
})

it('replaces the chosen text when the keyboard comes in and types', async () => {
  const user = start('Potato')
  await user.keyboard('tow{Enter}')
  expect(screen.getByText('Value: Kitchen towel')).toBeTruthy()
})

it('shows the whole list, without marks, before anything is typed', async () => {
  const user = start('Potato')
  await user.keyboard('{ArrowDown}')
  expect(offered()).toEqual(names)
  // eslint-disable-next-line testing-library/no-node-access -- The marked letters are found by their element, as they have no role or name.
  expect(document.querySelector('mark')).toBeNull()
})

it('keeps the value when the text is emptied and left', async () => {
  const user = start('Potato')
  await user.keyboard('{Backspace}')
  expect(offered()).toEqual(names)
  expect(screen.getByText('Value: Potato')).toBeTruthy()
  await user.keyboard('{Escape}')
  expect(field().value).toBe('Potato')
  expect(onBack).not.toHaveBeenCalled()
})

it('says so when nothing matches, and takes nothing', async () => {
  const user = start('Potato')
  await user.keyboard('xyz')
  expect(screen.getByText(/^Nothing matches “xyz”\./)).toBeTruthy()
  await user.keyboard('{Enter}')
  expect(onSave).not.toHaveBeenCalled()
  await user.keyboard('{Backspace}xyz{Escape}')
  expect(onBack).not.toHaveBeenCalled()
  expect(field().value).toBe('Potato')

  await user.keyboard('{Backspace}xyz{Tab}')
  expect(screen.getByText('Value: Potato')).toBeTruthy()
  expect(field().value).toBe('Potato')
  expect(onSave).not.toHaveBeenCalled()
})
