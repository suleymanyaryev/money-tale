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

export const NarrowPhone = meta.story({
  decorators: [(Story) => <div className="w-80">{Story()}</div>],
  play: async ({ canvas }) => {
    const nav = await canvas.findByRole('navigation', { name: 'Main' })
    await expect(nav.scrollWidth).toBe(320)
    await expect(canvas.getByRole('button', { name: 'Commands' })).toBeVisible()
  },
})
