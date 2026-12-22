import preview from '../../../../.storybook/preview'
import { MeasurePane } from './measure-pane'

const meta = preview.meta({
  component: MeasurePane,
  args: {
    name: 'kg',
    latest: [{ id: 't1', date: '2026-03-05', amount: -1164, currency: 'TMT', label: 'Potato' }],
  },
  parameters: { layout: 'padded' },
})

export const Used = meta.story()

export const Unused = meta.story({ args: { name: 'm2', latest: [] } })
