import preview from '../../../.storybook/preview'
import { Button } from './button'
import { SettingGroup } from './setting-group'
import { SettingRow } from './setting-row'

const meta = preview.meta({
  component: SettingGroup,
  parameters: { layout: 'padded' },
  decorators: [(Story) => <div className="max-w-2xl">{Story()}</div>],
  args: {
    title: 'Backup',
    children: (
      <>
        <SettingRow name="Last backup" action={<Button primary>Back up now</Button>}>
          20 December 2026 at 18:04
        </SettingRow>
        <SettingRow name="Backup reminder">After 7 days</SettingRow>
        <SettingRow name="Restore" action={<Button>Restore a backup</Button>} />
      </>
    ),
  },
})

export const WithRows = meta.story()

export const WithTip = meta.story({
  args: {
    title: 'Currencies',
    tip: {
      name: 'About rates',
      text: 'What one unit of a currency is worth in TMT, from the day the rate starts.',
    },
  },
})

/** The names stand above their values, and the buttons stay at the right. */
export const Narrow = meta.story({
  decorators: [(Story) => <div className="w-80">{Story()}</div>],
})
