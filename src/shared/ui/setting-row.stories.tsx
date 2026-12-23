import preview from '../../../.storybook/preview'
import { SettingRow } from './setting-row'

const meta = preview.meta({
  component: SettingRow,
  args: { name: 'Works offline', children: 'Yes' },
})

export const Default = meta.story()

export const LongValue = meta.story({
  args: {
    name: 'Protected from automatic clearing',
    children: 'No, the browser may clear it when the device runs short of space',
  },
})
