import { useState } from 'react'
import { expect, screen, waitFor } from 'storybook/test'
import preview from '../../../.storybook/preview'
import { Combobox } from './combobox'

const meta = preview.meta({
  component: Combobox,
  args: {
    label: 'Merge into',
    value: '',
    placeholder: 'Choose an item',
    options: [
      'Bread',
      'Dairy / Labneh cheese',
      'Dairy / White cheese',
      'Fruit / Cherry',
      'Kitchen towel',
    ].map((name) => ({ value: name, label: name })),
    onChange: () => {},
  },
  render: function Controlled(args) {
    const [value, setValue] = useState(args.value)
    return <Combobox {...args} value={value} onChange={setValue} />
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

export const Chosen = meta.story({ args: { value: 'Fruit / Cherry' } })

export const Open = meta.story({
  args: { value: 'Fruit / Cherry' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('combobox'))
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(5))
  },
})

/** Typing narrows the list, marks the letters and highlights the first match. */
export const Highlighted = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('combobox'), 'che')
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(4))
    await expect(screen.getAllByRole('option')[0]).toHaveAttribute('data-highlighted')
  },
})

export const NothingMatches = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('combobox'), 'xyz')
    await waitFor(() => expect(screen.getByText(/^Nothing matches “xyz”/)).toBeVisible())
  },
})

export const MoreOptionsThanFit = meta.story({
  args: {
    options: Array.from({ length: 40 }, (_, at) => ({ value: String(at), label: `Item ${at}` })),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('combobox'), 'item')
    const list = await screen.findByRole('listbox')
    await expect(getComputedStyle(list).scrollbarWidth).toBe('none')
    await userEvent.keyboard('{ArrowDown>15/}')
    const highlighted = screen.getByRole('option', { name: 'Item 15' })
    await waitFor(() => expect(highlighted).toHaveAttribute('data-highlighted'))
    await waitFor(() =>
      expect(highlighted.getBoundingClientRect().bottom).toBeLessThanOrEqual(
        list.getBoundingClientRect().bottom,
      ),
    )
  },
})

export const Disabled = meta.story({ args: { value: 'Bread', disabled: true } })

export const Refused = meta.story({ args: { error: 'choose an item' } })

export const RefusedOnAPhone = meta.story({
  args: { error: 'choose an item' },
  globals: { viewport: { value: 'mobile1' } },
})
