import preview from '../../../../.storybook/preview'
import { BuiltInCategories } from './built-in-categories'

const meta = preview.meta({
  component: BuiltInCategories,
  args: {
    categories: [
      {
        id: 'transfer',
        name: 'Transfer',
        kind: null,
        parent_id: null,
        icon: 'repeat',
        color: 'slate',
        archived: 0,
      },
      {
        id: 'commission',
        name: 'Commission',
        kind: 'expense',
        parent_id: null,
        icon: 'percent',
        color: 'slate',
        archived: 0,
      },
      {
        id: 'debt',
        name: 'Debt',
        kind: null,
        parent_id: null,
        icon: 'handshake',
        color: 'indigo',
        archived: 0,
      },
      {
        id: 'correction',
        name: 'Correction',
        kind: null,
        parent_id: null,
        icon: 'coins',
        color: 'slate',
        archived: 0,
      },
    ],
  },
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
})

export const Default = meta.story()
