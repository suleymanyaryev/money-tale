import { Trash2 } from 'lucide-react'
import { expect, waitFor } from 'storybook/test'
import preview from '../../../.storybook/preview'
import { Button } from '../ui/button'
import { useCommandStore, type Command } from './commands'
import { KeyPill } from './key-pill'
import type { Shortcut } from './shortcut'

const command = (id: string, shortcut: Shortcut): Command => ({
  id,
  title: id,
  shortcut,
  run: () => {},
})

const meta = preview.meta({
  component: KeyPill,
  args: { command: 'delete' },
  beforeEach: () => {
    const commands = [
      command('delete', 'prefix x'),
      command('previous', 'prefix ['),
      command('next', 'prefix ]'),
      command('expense', 'prefix e'),
      command('income', 'prefix i'),
    ]
    useCommandStore.setState({ armed: true, groups: new Map([[Symbol('story'), commands]]) })
    return () => useCommandStore.setState({ armed: false, groups: new Map() })
  },
})

const boxes = (elements: HTMLElement[]) =>
  elements.map((element) => {
    const { x, y, width, height } = element.getBoundingClientRect()
    return [x, y, width, height]
  })

export const OnButtons = meta.story({
  render: (args) => (
    <div className="flex items-center gap-4">
      <Button>
        Delete <KeyPill {...args} />
      </Button>
      <Button primary>
        Delete <KeyPill {...args} />
      </Button>
      <Button aria-label="Delete">
        <Trash2 size={14} aria-hidden />
        <KeyPill {...args} />
      </Button>
    </div>
  ),
  play: async ({ canvas }) => {
    // The font changes the widths once it has loaded.
    await document.fonts.ready
    const armed = boxes(canvas.getAllByRole('button'))
    await expect(canvas.getAllByText('X')).toHaveLength(3)
    useCommandStore.setState({ armed: false })
    await waitFor(() => expect(canvas.queryAllByText('X')).toEqual([]))
    await expect(boxes(canvas.getAllByRole('button'))).toEqual(armed)
    useCommandStore.setState({ armed: true })
  },
})

/** The first tab is the current one, which has the colour of the pill. */
export const OnTabs = meta.story({
  render: () => (
    <div className="relative grid w-64 grid-cols-2 rounded-ui border border-field bg-surface p-0.5 text-center">
      <span className="relative rounded-md bg-accent py-1 font-semibold text-on-accent">
        Expense <KeyPill command="expense" place="top" />
      </span>
      <span className="relative rounded-md py-1">
        Income <KeyPill command="income" place="top" />
      </span>
      <KeyPill command="previous" place="left" />
      <KeyPill command="next" place="right" />
    </div>
  ),
})
