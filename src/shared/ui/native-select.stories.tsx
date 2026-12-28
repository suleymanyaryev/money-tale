import { useState } from 'react'
import { expect } from 'storybook/test'
import preview from '../../../.storybook/preview'
import { NativeSelect } from './native-select'

const meta = preview.meta({
  component: NativeSelect,
  args: {
    label: 'Into wallet',
    value: '',
    placeholder: 'Choose a wallet',
    options: [
      { value: 'cash', label: 'Cash TMT' },
      { value: 'card', label: 'Card TMT' },
    ],
    onChange: () => {},
  },
  render: function Controlled(args) {
    const [value, setValue] = useState(args.value)
    return <NativeSelect {...args} value={value} onChange={setValue} />
  },
  globals: { viewport: { value: 'mobile1' } },
  decorators: [
    (Story) => (
      <div className="w-60">
        <Story />
      </div>
    ),
  ],
})

export const Placeholder = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('combobox')).toHaveDisplayValue('Choose a wallet')
    await expect(canvas.getByRole('option', { name: 'Choose a wallet' })).toBeDisabled()
  },
})

export const Chosen = meta.story({
  args: { value: 'card' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('combobox')).toHaveDisplayValue('Card TMT')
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
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: 'Income' })).toBeInTheDocument()
  },
})

export const Disabled = meta.story({ args: { value: 'card', disabled: true } })

export const Refused = meta.story({ args: { error: 'choose a wallet' } })

export const LabelNotDrawn = meta.story({
  args: { value: 'card', hideLabel: true },
  play: async ({ canvas }) => {
    const control = canvas.getByRole('combobox', { name: 'Into wallet' })
    await expect(control.parentElement!.clientHeight).toBe(control.offsetHeight)
  },
})
