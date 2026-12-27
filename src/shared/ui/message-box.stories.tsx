import preview from '../../../.storybook/preview'
import { Button } from './button'
import { MessageBox } from './message-box'

const meta = preview.meta({ component: MessageBox, args: { role: 'status' } })

export const Default = meta.story({
  args: {
    children: (
      <>
        <p className="min-w-0 flex-1">Wallet deleted.</p>
        <Button>Undo</Button>
      </>
    ),
  },
})

export const LongText = meta.story({
  args: {
    children: (
      <>
        <p className="min-w-0 flex-1 wrap-anywhere">
          The automatic backup failed. Could not write to
          /Volumes/Disk/Backups/money-tale/from-the-mac-on-the-desk.
        </p>
        <Button>Close</Button>
      </>
    ),
  },
})

export const Wrapping = meta.story({
  args: {
    className: 'flex-wrap',
    children: (
      <>
        <p className="min-w-40 flex-1">
          Money Tale was updated in another tab. Reload this one to match.
        </p>
        <Button>Later</Button>
        <Button primary>Reload</Button>
      </>
    ),
  },
})
