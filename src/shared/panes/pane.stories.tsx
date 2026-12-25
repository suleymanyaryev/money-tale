import { useEffect } from 'react'
import { useCommandStore } from '@/shared/commands/commands'
import preview from '../../../.storybook/preview'
import { Pane } from './pane'

const meta = preview.meta({
  component: Pane,
  args: {
    number: 2,
    start: () => {},
    className: 'w-96 rounded-xl border border-edge bg-surface p-5',
    children: (
      <button type="button" className="rounded-ui border border-field px-3 py-1">
        A control in the pane
      </button>
    ),
  },
  parameters: { layout: 'padded' },
  decorators: [
    (Story, { parameters }) => {
      const armed = parameters.armed === true
      // The armed state is the app's, so each story sets it and leaves it as it found it.
      useEffect(() => {
        useCommandStore.setState({ armed })
        return () => useCommandStore.setState({ armed: false })
      }, [armed])
      return <Story />
    },
  ],
})

/** Shown from the desktop width up: the border marks which of the panes the keys go to. */
export const Active = meta.story({
  render: (args) => (
    <div className="flex gap-3">
      <Pane {...args} number={1} />
      <Pane {...args} />
    </div>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getAllByRole('button')[0]!)
  },
})

/** With no other pane to go to, the pane that has the keys shows no border. */
export const ActiveAlone = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button'))
  },
})

export const NotActive = meta.story()

/** Between the prefix and the next key, the number hangs from the top-right corner. */
export const ArmedWithItsNumber = meta.story({ parameters: { armed: true } })

/** A pane that cannot be used now shows its number dimmed, and the number does nothing. */
export const ArmedAndDimmed = meta.story({ args: { usable: false }, parameters: { armed: true } })
