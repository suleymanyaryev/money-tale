import { expect } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { ProfileSettings } from './profile-settings'

const unnamed = () => localStorage.removeItem('profiles')

/** The name is read from the list, under the id of the profile that the preview gives every story. */
function name(named: string) {
  const list = { profiles: [{ id: 'story', name: named, file: 'story.db' }] }
  localStorage.setItem('profiles', JSON.stringify(list))
  return unnamed
}

const meta = preview.meta({
  component: ProfileSettings,
  decorators: [(Story) => <div className="w-80">{Story()}</div>],
})

export const Short = meta.story({ beforeEach: () => name('Real') })

/** The name wraps, as a phone has no hover to show the rest of one that is cut off. */
export const LongName = meta.story({
  beforeEach: () => name('Everything about the renovation of the flat on the second floor'),
  play: async ({ canvas }) => {
    const exit = await canvas.findByRole('button', { name: 'Exit' })
    const group = canvas.getByRole('heading', { name: 'Profile' }).parentElement!
    await expect(exit.getBoundingClientRect().right).toBeLessThanOrEqual(
      group.getBoundingClientRect().right,
    )
  },
})
