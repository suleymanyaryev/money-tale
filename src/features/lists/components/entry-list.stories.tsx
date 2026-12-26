import preview from '../../../../.storybook/preview'
import { EntryList } from './entry-list'

const meta = preview.meta({
  component: EntryList,
  args: {
    entries: [
      { id: 'kg', name: 'kg', uses: 5, builtIn: 1 },
      { id: 'pak', name: 'pak', uses: 2, builtIn: 0 },
    ],
    marker: '',
  },
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
})

export const BuiltInAndCounted = meta.story()
