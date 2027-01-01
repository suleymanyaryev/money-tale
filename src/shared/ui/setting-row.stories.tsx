import preview from '../../../.storybook/preview'
import { Button } from './button'
import { SettingGroup } from './setting-group'
import { SettingRow } from './setting-row'

const meta = preview.meta({
  component: SettingRow,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <div className="max-w-2xl">
        <SettingGroup title="App">{Story()}</SettingGroup>
      </div>
    ),
  ],
  args: { name: 'Works offline', children: 'Yes' },
})

export const Default = meta.story()

export const LongValue = meta.story({
  args: {
    name: 'Protected from automatic clearing',
    children: 'No, the browser may clear it when the device runs short of space',
  },
})

export const WithButton = meta.story({
  args: { name: 'Scanning endpoint', children: 'Not set up', action: <Button>Set up</Button> },
})

export const OnlyButton = meta.story({
  args: { name: 'Keyboard shortcuts', children: undefined, action: <Button>Show</Button> },
})
