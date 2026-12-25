import { expect } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { ReadsAsCell } from './reads-as-cell'

const meta = preview.meta({
  component: ReadsAsCell,
  args: { field: 'Item', value: 'Potato', source: 'typed', origin: 'typed' },
  decorators: [
    (Story) => (
      <dl className="w-44 text-[13px] leading-6">
        <Story />
      </dl>
    ),
  ],
})

export const Typed = meta.story({
  play: async ({ canvas }) => {
    const value = canvas.getByText('Potato')
    await expect(value).not.toHaveClass('text-anchor')
    await expect(value.parentElement).toHaveAttribute('title', 'typed')
  },
})

export const FilledIn = meta.story({
  args: { field: 'Wallet', value: 'Cash', source: 'set at the top', origin: 'filled' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Cash')).toHaveClass('text-anchor')
  },
})

export const New = meta.story({
  args: { value: 'pota', source: 'new', origin: 'new' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('pota')).toHaveClass('text-caution', 'font-semibold')
  },
})

export const Empty = meta.story({
  args: { value: '—', source: '', origin: undefined, muted: true },
})

export const Needed = meta.story({
  args: { field: 'Amount', value: 'needed', source: '', origin: undefined, warn: true },
})

export const TooLong = meta.story({
  args: { field: 'Note', value: 'paid at the door, and the rest is owed until Friday' },
  play: async ({ canvas }) => {
    const value = canvas.getByText(/^paid at the door/)
    await expect(value.scrollWidth).toBeGreaterThan(value.clientWidth)
  },
})
