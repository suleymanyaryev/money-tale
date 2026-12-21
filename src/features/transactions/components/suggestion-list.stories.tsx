import { expect, fn } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { SuggestionList } from './suggestion-list'

const meta = preview.meta({
  component: SuggestionList,
  args: {
    suggestions: [{ name: 'Potato' }, { name: 'Sweet potato' }, { name: 'pot', create: 'item' }],
    highlight: 0,
    onPick: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-96">
        <Story />
      </div>
    ),
  ],
})

export const ChosenFirst = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('option', { name: 'Potato', selected: true })).toBeVisible()
  },
})

export const ChosenByArrows = meta.story({ args: { highlight: 1 } })

export const CreateChosen = meta.story({
  args: { suggestions: [{ name: 'mango', create: 'item' }], highlight: 0 },
})

export const OnlyCreate = meta.story({
  args: { suggestions: [{ name: 'mango', create: 'item' }], highlight: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('option', { name: 'Create “mango”' })).toBeVisible()
  },
})
