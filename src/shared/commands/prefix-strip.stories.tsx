import preview from '../../../.storybook/preview'
import { PrefixStrip } from './prefix-strip'

const meta = preview.meta({
  component: PrefixStrip,
  decorators: [(Story) => <div className="w-46">{Story()}</div>],
})

const run = () => {}

/** Transactions with something to undo. */
export const SeveralActions = meta.story({
  args: {
    commands: [
      { id: 'add', title: 'Add transactions', shortcut: 'prefix n', run },
      { id: 'delete', title: 'Delete the chosen', shortcut: 'prefix d', run },
      { id: 'undo', title: 'Undo', shortcut: 'prefix u', run },
    ],
  },
})

/** Items with nothing to undo: only the page letters and the pane numbers work. */
export const NoActions = meta.story({ args: { commands: [] } })
