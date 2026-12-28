import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useCommandStore, useShortcutListener } from '@/shared/commands/commands'
import { focusFirstControl } from '@/shared/panes/list-panes'
import { Pane } from '@/shared/panes/pane'
import { usePaneCommands } from '@/shared/panes/pane-commands'
import { Panes } from '@/shared/panes/panes'
import { Combobox } from './combobox'
import { Select } from './select'
import { asPhone } from './test-phone'
import { shownIn } from './test-pick'

const options = [
  { value: 'cash', label: 'Cash', detail: '1,240.00 TMT' },
  { value: 'card', label: 'Card', detail: '8,615.50 TMT' },
  { value: 'usd', label: 'Dollars' },
]

beforeEach(() => useCommandStore.setState({ armed: false }))
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const control = () => screen.getByRole('combobox')
const highlighted = () =>
  screen.queryAllByRole('option').find((option) => option.dataset.highlighted !== undefined)
    ?.textContent
const popup = () => screen.queryByRole('listbox')
// happy-dom does not match `:focus` on every control, so the document is asked instead.
// eslint-disable-next-line testing-library/no-node-access
const focused = () => document.activeElement

describe.each([
  ['Select', Select],
  ['Combobox', Combobox],
])('%s', (_, Control) => {
  const onBack = vi.fn()
  beforeEach(() => onBack.mockReset())

  function Form({ start = 'cash' }: { start?: string }) {
    useShortcutListener('/')
    usePaneCommands()
    const [value, setValue] = useState(start)
    return (
      <Panes entry={2}>
        <Pane number={1} start={focusFirstControl}>
          <button type="button">Row</button>
        </Pane>
        <Pane number={2} start={focusFirstControl}>
          <div
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                onBack()
              }
            }}
          >
            <input aria-label="Before" />
            <Control
              label="Wallet"
              options={options}
              value={value}
              onChange={setValue}
              placeholder="Choose a wallet"
            />
            {value === 'card' && <input aria-label="Only for a card" />}
            <input aria-label="After" />
          </div>
        </Pane>
      </Panes>
    )
  }

  const Hinted = ({ error }: { error?: string }) => (
    <>
      <p id="hint">Where it goes.</p>
      <Control
        label="Wallet"
        options={options}
        value=""
        onChange={() => {}}
        aria-describedby="hint"
        error={error}
      />
    </>
  )

  async function openWithArrow(start?: string) {
    const user = userEvent.setup()
    render(<Form start={start} />)
    control().focus()
    await user.keyboard('{ArrowDown}')
    await waitFor(() => expect(highlighted()).toBeTruthy())
    return user
  }
  it('is ours at the desktop width and the browser’s below it', () => {
    const { unmount } = render(<Form />)
    expect(control().tagName).not.toBe('SELECT')
    expect(shownIn(control())).toBe('Cash')
    unmount()

    asPhone()
    render(<Form />)
    expect(screen.getByLabelText('Wallet').tagName).toBe('SELECT')
    expect(screen.getAllByRole('combobox')).toHaveLength(1)
    expect(screen.getAllByRole('option').map(({ textContent }) => textContent)).toEqual([
      'Choose a wallet',
      'Cash',
      'Card',
      'Dollars',
    ])
  })

  it('shows its placeholder while nothing is chosen, and does not offer it', async () => {
    await openWithArrow('')
    expect(screen.getAllByRole('option')).toHaveLength(3)
    cleanup()
    render(<Form start="" />)
    const shown = control()
    expect(shown instanceof HTMLInputElement ? shown.placeholder : shown.textContent).toBe(
      'Choose a wallet',
    )
  })

  it('marks the chosen option', async () => {
    await openWithArrow()
    expect(screen.getByRole('option', { selected: true }).textContent).toContain('Cash')
    expect(highlighted()).toContain('Cash')
  })

  it('takes the highlighted option with Enter and keeps the keyboard', async () => {
    const user = await openWithArrow()
    await user.keyboard('{ArrowDown}{Enter}')
    expect(popup()).toBeNull()
    expect(shownIn(control())).toBe('Card')
    expect(focused()).toBe(control())
  })

  it.each([
    ['saves the form around it', false, 1],
    ['does nothing while the form cannot be saved', true, 0],
  ])('%s with Enter on the closed control', async (_name, disabled, saves) => {
    const onSave = vi.fn()
    const user = userEvent.setup()
    render(
      <form
        onSubmit={(event) => {
          event.preventDefault()
          onSave()
        }}
      >
        <Control label="Wallet" options={options} value="cash" onChange={() => {}} />
        <button type="button">Cancel</button>
        <button type="submit" disabled={disabled}>
          Save
        </button>
      </form>,
    )
    control().focus()
    await user.keyboard('{ArrowDown}')
    await waitFor(() => expect(highlighted()).toBeTruthy())
    await user.keyboard('{Enter}')
    expect(popup()).toBeNull()
    expect(onSave).not.toHaveBeenCalled()
    await user.keyboard('{Enter}')
    expect(popup()).toBeNull()
    expect(onSave).toHaveBeenCalledTimes(saves)
  })

  it('does nothing with Enter on the closed control outside a form', async () => {
    const user = userEvent.setup()
    render(<Form />)
    control().focus()
    await user.keyboard('{Enter}')
    expect(popup()).toBeNull()
    expect(focused()).toBe(control())
  })

  it('takes a clicked option', async () => {
    const user = userEvent.setup()
    render(<Form />)
    await user.click(control())
    await user.click(await screen.findByRole('option', { name: /Dollars/ }))
    expect(shownIn(control())).toBe('Dollars')
    expect(focused()).toBe(control())
  })

  it('takes it with Tab and lands on the next stop of the pane, also one that the taking has drawn', async () => {
    const user = await openWithArrow()
    await user.keyboard('{ArrowDown}{Tab}')
    expect(popup()).toBeNull()
    expect(shownIn(control())).toBe('Card')
    expect(focused()).toBe(screen.getByLabelText('Only for a card'))
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(focused()).toBe(screen.getByLabelText('Only for a card'))
  })

  it('takes it with Shift+Tab and lands on the stop before', async () => {
    const user = await openWithArrow()
    await user.keyboard('{ArrowDown}{Shift>}{Tab}{/Shift}')
    expect(shownIn(control())).toBe('Card')
    expect(focused()).toBe(screen.getByLabelText('Before'))
  })

  it('only closes with Esc, and the next Esc belongs to the pane', async () => {
    const user = await openWithArrow()
    await user.keyboard('{ArrowDown}{Escape}')
    expect(popup()).toBeNull()
    expect(shownIn(control())).toBe('Cash')
    expect(focused()).toBe(control())
    expect(onBack).not.toHaveBeenCalled()

    await user.keyboard('{Escape}')
    expect(onBack).toHaveBeenCalledTimes(1)
    expect(shownIn(control())).toBe('Cash')
  })

  it('closes on the prefix, which arms, and the next key moves the keyboard', async () => {
    const user = await openWithArrow()
    await user.keyboard('{ArrowDown}{Control>}b{/Control}')
    expect(popup()).toBeNull()
    expect(useCommandStore.getState().armed).toBe(true)
    expect(focused()).toBe(control())
    expect(shownIn(control())).toBe('Cash')
    await user.keyboard('1')
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(focused()).toBe(screen.getByRole('button', { name: 'Row' }))
  })

  it('does not open when Tab goes through it', async () => {
    const user = userEvent.setup()
    render(<Form />)
    screen.getByLabelText('Before').focus()
    await user.keyboard('{Tab}')
    expect(focused()).toBe(control())
    expect(popup()).toBeNull()
    await user.keyboard('{Tab}')
    expect(focused()).toBe(screen.getByLabelText('After'))
  })

  it.each(['desktop', 'phone'])(
    'says why a choice was refused, under the control that it names, on a %s',
    (width) => {
      if (width === 'phone') {
        asPhone()
      }
      const { rerender } = render(<Hinted />)
      expect(screen.queryByRole('alert')).toBeNull()
      expect(control().getAttribute('aria-invalid')).toBeNull()
      expect(control().getAttribute('aria-describedby')).toBe('hint')

      rerender(<Hinted error="choose a wallet" />)
      const reason = screen.getByRole('alert')
      expect(reason.textContent).toBe('choose a wallet')
      expect(control().getAttribute('aria-invalid')).toBe('true')
      expect(control().getAttribute('aria-describedby')).toBe(`hint ${reason.id}`)
    },
  )

  it.each(['desktop', 'phone'])(
    'follows a value that a form changes, and gives it the chosen one, on a %s',
    async (width) => {
      if (width === 'phone') {
        asPhone()
      }
      const onSave = vi.fn()
      function Bound({ stored }: { stored: string }) {
        const { control: bound, handleSubmit } = useForm({ values: { wallet: stored } })
        return (
          <form onSubmit={(event) => void handleSubmit((values) => void onSave(values))(event)}>
            <Controller
              control={bound}
              name="wallet"
              render={({ field }) => <Control label="Wallet" options={options} {...field} />}
            />
            <button type="submit">Save</button>
          </form>
        )
      }
      const user = userEvent.setup()
      const save = () => user.click(screen.getByRole('button', { name: 'Save' }))
      const { rerender } = render(<Bound stored="cash" />)
      rerender(<Bound stored="usd" />)
      await save()
      expect(onSave).toHaveBeenLastCalledWith({ wallet: 'usd' })
      if (width === 'phone') {
        await user.selectOptions(control(), 'card')
      } else {
        expect(shownIn(control())).toBe('Dollars')
        await user.click(control())
        await user.click(await screen.findByRole('option', { name: /Card/ }))
      }
      await save()
      expect(onSave).toHaveBeenLastCalledWith({ wallet: 'card' })
    },
  )
})

it('shows the second text of an option of a Select', async () => {
  const user = userEvent.setup()
  render(<Select label="Wallet" options={options} value="cash" onChange={() => {}} />)
  await user.click(control())
  const card = await screen.findByRole('option', { name: /Card/ })
  expect(card.textContent).toBe('Card 8,615.50 TMT')
})

it.each(['desktop', 'phone'])(
  'is found by its id and by a label that is not drawn, on a %s',
  (width) => {
    if (width === 'phone') {
      asPhone()
    }
    render(
      <Select
        id="wallet"
        label="Wallet"
        hideLabel
        options={options}
        value=""
        onChange={() => {}}
      />,
    )
    expect(screen.getByRole('combobox', { name: 'Wallet' }).id).toBe('wallet')
  },
)
