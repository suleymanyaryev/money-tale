import { expect } from 'storybook/test'
import preview from '../../../.storybook/preview'
import { TextField } from './text-field'
import { TextInput } from './text-input'

const meta = preview.meta({
  component: TextField,
  args: { label: 'Name' },
  decorators: [
    (Story) => (
      <div className="w-72">
        <Story />
      </div>
    ),
  ],
})

export const Empty = meta.story({ args: { placeholder: 'Cash' } })

export const Filled = meta.story({ args: { defaultValue: 'Home Balance' } })

export const WithAHiddenLabel = meta.story({
  args: { hideLabel: true, defaultValue: 'Home Balance' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: 'Name' })).toHaveValue('Home Balance')
    await expect(canvas.getByText('Name').getBoundingClientRect().width).toBe(1)
  },
})

export const Refused = meta.story({
  args: { label: 'Opening balance', defaultValue: '1.840', error: 'at most 2 decimals' },
})

export const Disabled = meta.story({ args: { defaultValue: 'Home Balance', disabled: true } })

/** The input on its own, for a place with no label above it. */
export const BareInput = meta.story({
  render: () => (
    <div className="grid gap-2">
      <TextInput aria-label="Empty" placeholder="Search icons" />
      <TextInput aria-label="Filled" defaultValue="Home Balance" />
      <TextInput aria-label="Refused" aria-invalid defaultValue="1.840" />
    </div>
  ),
})
