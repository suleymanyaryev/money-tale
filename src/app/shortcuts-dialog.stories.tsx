import { expect, screen, waitFor, within } from 'storybook/test'
import preview from '../../.storybook/preview'
import { withRouter } from '../../.storybook/with-router'
import { useCommands, useCommandStore, type Command } from '@/shared/commands/commands'
import { usePaneStore } from '@/shared/panes/pane-moves'
import { ShortcutsDialog } from './shortcuts-dialog'

const run = () => {}
const key = (
  group: string,
  shortcut: NonNullable<Command['shortcut']>,
  title: string,
  panes?: string[],
): Command => ({ id: `${group} ${title}`, title, shortcut, group, panes, run })

// Some of the keys of each heading. The features that register the real ones need the database.
const listed = [
  key('General', 'prefix u', 'Undo'),
  key('Navigation', 'prefix t', 'Go to Transactions'),
  key('Navigation', 'prefix shift+tab', 'Previous pane'),
  key('Transactions', 'prefix /', 'Search transactions'),
  key('Transactions', 'prefix n', 'Add transactions'),
  key('Transactions', 'prefix x', 'Transaction: delete', ['list', 'details', 'add']),
  key('Transactions', 'prefix x', 'Selected transactions: delete', ['list', 'selection']),
  key('Transactions', 'prefix g', 'Selected transactions: deselect those that refused', [
    'selection',
  ]),
  key('Transactions', 'prefix z', 'Advanced search: clear all', ['advanced search']),
  key('Transactions', 'prefix p', 'Transaction: add to the open receipt', ['details', 'add']),
  key('Add pane', 'alt+r', 'Add pane: empty row'),
  key('Add pane', 'alt+[', 'Add pane: date a day back'),
  key('Transactions', 'prefix h', 'Quick line: show or hide the examples', ['quick line']),
  key('Wallets', 'alt+arrowup', 'Move wallet up'),
  key('Debts', 'prefix g', 'Forgive the rest'),
  key('Reports', 'prefix [', 'Reports: previous month or year'),
  key('Categories', 'prefix h', 'Show or hide the archived categories'),
  key('Items', 'prefix h', 'Price history'),
  key('Items', 'prefix m', 'Merge item'),
  key('Lists', 'prefix p', 'People'),
  key('Settings', 'prefix a', 'Ask again to protect the data from clearing'),
]

function Listed() {
  useCommands(listed)
  return null
}

const meta = preview.meta({
  component: ShortcutsDialog,
  decorators: [
    (Story) => (
      <>
        <Listed />
        {Story()}
      </>
    ),
    withRouter,
  ],
  beforeEach: () => {
    useCommandStore.setState({ shortcutsOpen: true })
    usePaneStore.setState({ activeName: 'add' })
    return () => {
      useCommandStore.setState({ shortcutsOpen: false })
      usePaneStore.setState({ activeName: undefined })
    }
  },
})

// The dialog is outside the story's own element, so the stories look for it on the whole screen.
const shown = () => screen.findByRole('dialog', { name: 'Keyboard shortcuts' })

/** Opened on Transactions with the keyboard in the add grid. */
export const FromTheAddPane = meta.story({
  play: async () => {
    const dialog = within(await shown())
    const [first] = dialog.getAllByRole('heading', { level: 4 })
    await expect(first).toHaveTextContent('Add pane')
  },
})

export const OnAPhone = meta.story({
  globals: { viewport: { value: 'mobile1' } },
  play: async () => {
    const dialog = await shown()
    await expect(dialog.scrollWidth).toBe(dialog.clientWidth)
    const list = dialog.querySelector('[data-scroll-viewport]')!
    await expect(list.scrollHeight).toBeGreaterThan(list.clientHeight)
    // The keyboard starts on the content, so the arrows scroll the list, from its top.
    await waitFor(() => expect(list.contains(document.activeElement)).toBe(true))
    await expect(screen.getByRole('button', { name: 'Close' })).not.toHaveFocus()
    await expect(list.scrollTop).toBe(0)
    await expect(screen.getByRole('button', { name: 'Close' })).toBeVisible()
  },
})
