import { useState } from 'react'
import { expect, screen, waitFor } from 'storybook/test'
import preview from '../../../.storybook/preview'
import { Select } from './select'

const meta = preview.meta({
  component: Select,
  args: {
    label: 'Into wallet',
    value: '',
    placeholder: 'Choose a wallet',
    options: [
      { value: 'cash', label: 'Cash TMT', detail: '1,240.00 TMT' },
      { value: 'card', label: 'Card TMT', detail: '8,615.50 TMT' },
      { value: 'usd', label: 'Cash USD', detail: '300.00 USD' },
      { value: 'savings', label: 'Savings USD', detail: '2,000.00 USD' },
    ],
    onChange: () => {},
  },
  render: function Controlled(args) {
    const [value, setValue] = useState(args.value)
    return <Select {...args} value={value} onChange={setValue} />
  },
  parameters: {
    // Base UI puts them around an open popup. They hand the focus on, and never keep it.
    a11y: { context: { exclude: ['[data-base-ui-focus-guard]'] } },
  },
  decorators: [
    (Story) => (
      <div className="h-80 w-60">
        <Story />
      </div>
    ),
  ],
})

export const Closed = meta.story()

export const Chosen = meta.story({ args: { value: 'card' } })

export const Open = meta.story({
  args: { value: 'card' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('combobox'))
    await waitFor(() => expect(screen.getByRole('option', { name: /Card TMT/ })).toBeVisible())
    await expect(screen.getByRole('listbox').getBoundingClientRect().width).toBeGreaterThanOrEqual(
      238,
    )
  },
})

/** The chosen option has the check mark, and the highlighted one the tint and the bar. */
export const Highlighted = meta.story({
  args: { value: 'card' },
  play: async ({ canvas, userEvent }) => {
    canvas.getByRole('combobox').focus()
    await userEvent.keyboard('{ArrowDown}')
    await waitFor(() => expect(screen.getByRole('option', { name: /Card TMT/ })).toHaveFocus())
    await userEvent.keyboard('{ArrowDown}')
    await waitFor(() => expect(screen.getByRole('option', { name: /Cash USD/ })).toHaveFocus())
  },
})

export const Groups = meta.story({
  args: {
    label: 'Parent',
    value: 'home',
    options: [
      { value: '', label: 'None (top level)' },
      {
        label: 'Expense',
        options: [
          { value: 'food', label: 'Food' },
          { value: 'home', label: 'Home' },
        ],
      },
      { label: 'Income', options: [{ value: 'salary', label: 'Salary' }] },
    ],
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('combobox'))
    await waitFor(() => expect(screen.getByRole('group', { name: 'Income' })).toBeVisible())
  },
})

export const MoreOptionsThanFit = meta.story({
  args: {
    value: '30',
    options: Array.from({ length: 40 }, (_, at) => ({ value: String(at), label: `Wallet ${at}` })),
  },
  play: async ({ canvas, userEvent }) => {
    canvas.getByRole('combobox').focus()
    await userEvent.keyboard('{ArrowDown}')
    const chosen = await screen.findByRole('option', { selected: true })
    await waitFor(() =>
      expect(chosen.getBoundingClientRect().bottom).toBeLessThanOrEqual(
        screen.getByRole('listbox').getBoundingClientRect().bottom,
      ),
    )
    await expect(getComputedStyle(screen.getByRole('listbox')).scrollbarWidth).toBe('none')
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}')
    const highlighted = screen.getByRole('option', { name: 'Wallet 33' })
    await waitFor(() => expect(highlighted).toHaveFocus())
    await waitFor(() =>
      expect(highlighted.getBoundingClientRect().bottom).toBeLessThanOrEqual(
        screen.getByRole('listbox').getBoundingClientRect().bottom,
      ),
    )
  },
})

export const Disabled = meta.story({ args: { value: 'card', disabled: true } })

export const Refused = meta.story({ args: { error: 'choose a wallet' } })

export const RefusedOnAPhone = meta.story({
  args: { error: 'choose a wallet' },
  globals: { viewport: { value: 'mobile1' } },
})

export const LabelNotDrawn = meta.story({
  args: { value: 'card', hideLabel: true },
  play: async ({ canvas }) => {
    const control = canvas.getByRole('combobox', { name: 'Into wallet' })
    await expect(control.parentElement!.clientHeight).toBe(control.offsetHeight)
  },
})
