import { expect } from 'storybook/test'
import preview from '../../.storybook/preview'
import { withRouter } from '../../.storybook/with-router'
import { PhoneNav } from './phone-nav'

const meta = preview.meta({
  component: PhoneNav,
  parameters: { layout: 'fullscreen' },
  decorators: [withRouter],
})

export const Phone = meta.story()

/** The narrowest width with the full size of its words. */
export const MiddlePhone = meta.story({
  decorators: [(Story) => <div className="w-[361px]">{Story()}</div>],
  play: async ({ canvas }) => {
    const nav = await canvas.findByRole('navigation', { name: 'Main' })
    await expect(nav.scrollWidth).toBe(361)
  },
})

export const NarrowPhone = meta.story({
  decorators: [(Story) => <div className="w-80">{Story()}</div>],
  play: async ({ canvas }) => {
    const nav = await canvas.findByRole('navigation', { name: 'Main' })
    await expect(nav.scrollWidth).toBe(320)
    await expect(canvas.getByRole('button', { name: 'Commands' })).toBeVisible()
  },
})
