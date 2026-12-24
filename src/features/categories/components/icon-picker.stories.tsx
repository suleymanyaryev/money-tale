import { useState } from 'react'
import { expect, fn } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import type { CategoryIconName } from '@/shared/category/category-icons'
import { IconPicker } from './icon-picker'

const meta = preview.meta({
  component: IconPicker,
  args: { value: 'utensils', color: 'green', onChange: fn() },
  render: (args) => {
    const [value, setValue] = useState<CategoryIconName>(args.value)
    return <IconPicker value={value} color={args.color} onChange={setValue} />
  },
  decorators: [
    (Story) => (
      <div className="w-96">
        <Story />
      </div>
    ),
  ],
})

export const Default = meta.story()

export const OnAnotherColor = meta.story({ args: { value: 'bus', color: 'indigo' } })

export const Searched = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('searchbox', { name: 'Search icons' }), 'haircut')
    await expect(canvas.getByRole('radio', { name: 'Scissors' })).toBeVisible()
  },
})

export const NothingFound = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('searchbox', { name: 'Search icons' }), 'zzzz')
    await expect(canvas.getByText('No icon for that.')).toBeVisible()
  },
})

export const ArrowsToAnIconBelow = meta.story({
  play: async ({ canvas, canvasElement, userEvent }) => {
    const area = canvasElement
      .querySelector(':scope [data-scroll-viewport]')!
      .getBoundingClientRect()
    canvas.getByRole('radio', { checked: true }).focus()
    for (let step = 0; step < 40; step++) {
      await userEvent.keyboard('{ArrowRight}')
      const icon = document.activeElement!.closest('label')!.getBoundingClientRect()
      await expect(icon.top - area.top).toBeGreaterThanOrEqual(3)
      await expect(area.bottom - icon.bottom).toBeGreaterThanOrEqual(3)
    }
  },
})
