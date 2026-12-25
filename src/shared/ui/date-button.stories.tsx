import { useState } from 'react'
import { expect, screen, waitFor } from 'storybook/test'
import preview from '../../../.storybook/preview'
import { DateButton } from './date-button'

const meta = preview.meta({
  component: DateButton,
  args: { label: 'Date for all', value: '2026-12-24', onChange: () => {} },
  render: function Controlled(args) {
    const [value, setValue] = useState(args.value)
    return <DateButton {...args} value={value} onChange={setValue} />
  },
  parameters: {
    // Base UI puts them around an open popup. They hand the focus on, and never keep it.
    a11y: { context: { exclude: ['[data-base-ui-focus-guard]'] } },
  },
  decorators: [
    (Story) => (
      <div className="h-96 w-60">
        <Story />
      </div>
    ),
  ],
})

export const Closed = meta.story()

export const Open = meta.story({
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Date for all: Thu 24 Dec' })
    await userEvent.click(button)
    await waitFor(() => expect(screen.getByRole('button', { name: /^24 Dec/ })).toHaveFocus())
    await expect(screen.getByRole('dialog', { name: 'Calendar' })).toBeVisible()
  },
})

export const OnAPhone = meta.story({
  globals: { viewport: { value: 'mobile1' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText('Date for all')).toHaveValue('2026-12-24')
    await expect(canvas.queryByRole('button')).toBeNull()
  },
})
