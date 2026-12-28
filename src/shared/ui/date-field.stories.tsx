import { useState } from 'react'
import { expect, screen, waitFor } from 'storybook/test'
import preview from '../../../.storybook/preview'
import { DateField } from './date-field'

const meta = preview.meta({
  component: DateField,
  args: { label: 'Date', value: '2026-12-18', onChange: () => {} },
  render: function Controlled(args) {
    const [value, setValue] = useState(args.value)
    return <DateField {...args} value={value} onChange={setValue} />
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

export const Empty = meta.story({ args: { value: '' } })

export const Filled = meta.story()

export const Open = meta.story({
  play: async ({ canvas, userEvent }) => {
    canvas.getByRole('textbox').focus()
    await userEvent.keyboard('{ArrowDown}')
    await waitFor(() => expect(screen.getByRole('button', { name: /^18 Dec/ })).toHaveFocus())
    await expect(screen.getByRole('dialog', { name: 'Calendar' })).toBeVisible()
  },
})

/** Today has the thin frame. */
export const OpenOnToday = meta.story({
  args: { value: '' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Open calendar' }))
    await waitFor(() => expect(screen.getByRole('button', { name: /^Today/ })).toHaveFocus())
  },
})

export const Refused = meta.story({
  args: { value: '18.12.2026', error: 'not a date, such as 2026-12-18' },
})

/** The browser's own field takes no other text, so it is refused while empty. */
export const RefusedOnAPhone = meta.story({
  args: { value: '', error: 'type the date' },
  globals: { viewport: { value: 'mobile1' } },
})

export const WithAnEarliestDay = meta.story({
  args: { label: 'End', earliest: '2026-12-10' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Open calendar' }))
    await waitFor(() => expect(screen.getByRole('button', { name: /^18 Dec/ })).toHaveFocus())
    await expect(screen.getByRole('button', { name: /^9 Dec/ })).toBeDisabled()
    await expect(screen.getByRole('button', { name: /^10 Dec/ })).toBeEnabled()
  },
})

export const Disabled = meta.story({ args: { disabled: true } })
