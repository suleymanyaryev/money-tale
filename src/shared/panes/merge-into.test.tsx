import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRef } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { MergeInto } from './merge-into'
import { requestMerge } from './merge-request'
import { asPhone } from '@/shared/ui/test-phone'
import { pick } from '@/shared/ui/test-pick'

const options = [
  { value: 'pear', label: 'Fruit / Pear' },
  { value: 'milk', label: 'Milk' },
]
const onMerge = vi.fn()

/** As the action bar of a chosen row does. */
function Bar() {
  const mergeRef = useRef<HTMLButtonElement>(null)
  return (
    <>
      <button ref={mergeRef} type="button" onClick={() => requestMerge('apple')}>
        Merge
      </button>
      <MergeInto
        rowId="apple"
        placeholder="Choose an item"
        options={options}
        onMerge={onMerge}
        mergeButton={mergeRef}
      />
    </>
  )
}

beforeEach(() => {
  onMerge.mockReset()
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const mergeButton = () => screen.getByRole('button', { name: 'Merge' })
// By its role: the open list of the desktop has this name too.
const field = () => screen.getByRole<HTMLInputElement>('combobox', { name: 'Merge into' })
const shown = () => screen.queryByRole('combobox', { name: 'Merge into' }) !== null
// happy-dom's `:focus` does not match a select, so the document is asked instead.
// eslint-disable-next-line testing-library/no-node-access
const hasFocus = (element: Element) => document.activeElement === element

it('opens on a request for its row, with the focus in its field', () => {
  render(<Bar />)
  expect(shown()).toBe(false)
  act(() => requestMerge('apple'))
  expect(hasFocus(field())).toBe(true)
  expect(field().placeholder).toBe('Choose an item')
})

it('does not open on a request made before it was mounted, or for another row', () => {
  act(() => requestMerge('apple'))
  render(<Bar />)
  expect(shown()).toBe(false)
  act(() => requestMerge('milk'))
  expect(shown()).toBe(false)
})

async function open() {
  const user = userEvent.setup()
  render(<Bar />)
  await user.click(mergeButton())
  return user
}

const cancel = () => screen.getByRole('button', { name: 'Cancel' })
const confirm = () => screen.getByRole('button', { name: 'Merge into Fruit / Pear' })

it('shows the button of a picked target, which hands it over and leaves all of it open', async () => {
  const user = await open()
  expect(screen.queryByRole('button', { name: /^Merge into/ })).toBeNull()
  await pick(user, field(), 'Fruit / Pear')
  await user.click(confirm())
  expect(onMerge).toHaveBeenCalledWith('pear')
  expect(field().value).toBe('Fruit / Pear')
})

it('closes on Cancel, gives the focus to Merge and opens with nothing picked', async () => {
  const user = await open()
  await pick(user, field(), 'Fruit / Pear')
  await user.click(cancel())
  expect(shown()).toBe(false)
  expect(hasFocus(mergeButton())).toBe(true)

  await user.click(mergeButton())
  expect(field().value).toBe('')
  expect(screen.queryByRole('button', { name: /^Merge into/ })).toBeNull()
})

it('closes only the popup on Escape while it is open, and all of it on the next one', async () => {
  const user = await open()
  await user.keyboard('{ArrowDown}')
  expect(screen.getByRole('listbox')).toBeTruthy()
  await user.keyboard('{Escape}')
  expect(screen.queryByRole('listbox')).toBeNull()
  expect(hasFocus(field())).toBe(true)

  await user.keyboard('{Escape}')
  expect(shown()).toBe(false)
  expect(hasFocus(mergeButton())).toBe(true)
})

it.each([
  ['the button of the picked target', confirm],
  ['Cancel', cancel],
])('closes on Escape on %s', async (_, button) => {
  const user = await open()
  await pick(user, field(), 'Fruit / Pear')
  button().focus()
  await user.keyboard('{Escape}')
  expect(shown()).toBe(false)
  expect(hasFocus(mergeButton())).toBe(true)
})

it('stays open on the Escape that an input method takes while it composes', async () => {
  const user = await open()
  await user.keyboard('{ArrowDown}')
  fireEvent.keyDown(field(), { key: 'Escape', isComposing: true })
  expect(shown()).toBe(true)
})

it('takes the focus again on a second request and keeps the pick', async () => {
  const user = await open()
  await pick(user, field(), 'Fruit / Pear')
  mergeButton().focus()
  act(() => requestMerge('apple'))
  expect(hasFocus(field())).toBe(true)
  expect(field().value).toBe('Fruit / Pear')
})

it('is the select of the browser on a phone, with Cancel as its way out', async () => {
  asPhone()
  const user = await open()
  expect(field().tagName).toBe('SELECT')
  expect(hasFocus(field())).toBe(true)
  await user.click(cancel())
  expect(shown()).toBe(false)
  expect(hasFocus(mergeButton())).toBe(true)
})
