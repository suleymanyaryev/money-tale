import preview from '../../../.storybook/preview'
import { SettingGroup } from './setting-group'
import { SettingRow } from './setting-row'

const meta = preview.meta({
  component: SettingGroup,
  args: {
    title: 'Your data',
    children: <SettingRow name="Last backup">20 December 2026 at 18:04</SettingRow>,
  },
})

export const WithRow = meta.story()
