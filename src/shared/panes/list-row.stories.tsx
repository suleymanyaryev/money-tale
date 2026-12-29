import preview from '../../../.storybook/preview'
import { ListRow } from './list-row'

const meta = preview.meta({
  component: ListRow,
  args: {
    chosen: false,
    tabbable: true,
    onChoose: () => {},
    className: 'min-h-11 justify-between gap-3 px-3.5 py-2',
    children: (
      <>
        <span className="truncate">Cash</span>
        <span className="text-xs text-muted tabular-nums">12</span>
      </>
    ),
  },
  decorators: [
    (Story) => (
      <div className="w-80 rounded-xl border border-edge bg-surface">
        <Story />
      </div>
    ),
  ],
})

export const NotChosen = meta.story()

export const Chosen = meta.story({ args: { chosen: true } })

/** The ring is inside the row, so the rounded list does not cut it off. */
export const Focused = meta.story({
  args: { chosen: true },
  play: async ({ userEvent }) => {
    await userEvent.tab()
  },
})
