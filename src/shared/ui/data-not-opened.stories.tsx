import preview from '../../../.storybook/preview'
import { DataNotOpened } from './data-not-opened'

const meta = preview.meta({
  component: DataNotOpened,
  parameters: { layout: 'fullscreen' },
  args: { message: 'The operation failed for an unknown transient reason.' },
})

export const StorageBlocked = meta.story()

export const InAProfile = meta.story({ args: { onExit: () => {} } })

export const NewerDataInTheDesktopApp = meta.story({
  args: { needsNewerBuild: true, onExit: () => {} },
})
